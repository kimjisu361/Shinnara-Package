import crypto from 'node:crypto';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

interface IdentityToolkitUser {
  localId?: string;
  email?: string;
  emailVerified?: boolean;
  disabled?: boolean;
}

interface IdentityToolkitLookupResponse {
  users?: IdentityToolkitUser[];
  error?: {
    message?: string;
  };
}

interface StorageObjectResponse {
  name?: string;
  bucket?: string;
  contentType?: string;
  size?: string;
  downloadTokens?: string;
  error?: {
    code?: number;
    message?: string;
  };
}

export type AdminVerifySuccess = {
  ok: true;
  status: 200;
  idToken: string;
  uid: string;
  email: string;
  emailVerified: true;
};

export type AdminVerifyFailure = {
  ok: false;
  status: 401 | 403 | 500;
  message: string;
};

export type AdminVerifyOutcome = AdminVerifySuccess | AdminVerifyFailure;

export function getFirebaseApiKey(): string {
  return (
    process.env.FIREBASE_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    ''
  ).trim();
}

export function getFirebaseProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    ''
  ).trim();
}

export function getFirebaseStorageBucket(): string {
  return (
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.VITE_FIREBASE_STORAGE_BUCKET ||
    ''
  ).trim();
}

export function getAllowedAdminEmail(): string {
  return (
    process.env.ADMIN_ALLOWED_EMAIL ||
    process.env.VITE_ADMIN_ALLOWED_EMAIL ||
    'rlawltn2232@gmail.com'
  )
    .toLowerCase()
    .trim();
}

/**
 * Verifies a Firebase ID Token via Google Identity Toolkit and checks admin email + email_verified.
 */
export async function verifyAdminToken(authHeader: string | undefined): Promise<AdminVerifyOutcome> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      message: '인증 토큰이 누락되었거나 Bearer 형식이 아닙니다.',
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return {
      ok: false,
      status: 401,
      message: '유효한 ID 토큰이 비어 있습니다.',
    };
  }

  const apiKey = getFirebaseApiKey();
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      message: '서버 환경변수(FIREBASE_API_KEY 또는 VITE_FIREBASE_API_KEY)가 설정되지 않았습니다.',
    };
  }

  const expectedProjectId = getFirebaseProjectId();
  const allowedAdminEmail = getAllowedAdminEmail();

  try {
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      return {
        ok: false,
        status: 401,
        message: '토큰 형식(JWT)이 올바르지 않습니다.',
      };
    }

    const payloadBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payloadJson = Buffer.from(payloadBase64, 'base64').toString('utf8');
    const payload = JSON.parse(payloadJson) as { aud?: string; iss?: string };

    if (
      expectedProjectId &&
      (payload.aud !== expectedProjectId ||
        payload.iss !== `https://securetoken.google.com/${expectedProjectId}`)
    ) {
      return {
        ok: false,
        status: 401,
        message: '토큰 발급 대상 프로젝트(Audience)가 일치하지 않습니다.',
      };
    }
  } catch {
    return {
      ok: false,
      status: 401,
      message: '토큰 형식(JWT)을 파싱할 수 없습니다.',
    };
  }

  const verifyUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`;
  const verifyRes = await fetch(verifyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  if (!verifyRes.ok) {
    const errData = (await verifyRes.json().catch(() => ({}))) as IdentityToolkitLookupResponse;
    const errMsg = errData.error?.message || '토큰 검증 실패';
    return {
      ok: false,
      status: 401,
      message: `유효하지 않거나 만료된 토큰입니다: ${errMsg}`,
    };
  }

  const verifyData = (await verifyRes.json()) as IdentityToolkitLookupResponse;
  const userRecord = verifyData.users?.[0];

  if (!userRecord) {
    return {
      ok: false,
      status: 401,
      message: '토큰에 해당하는 사용자 계정을 찾을 수 없습니다.',
    };
  }

  if (userRecord.disabled) {
    return {
      ok: false,
      status: 403,
      message: '비활성화된 사용자 계정입니다.',
    };
  }

  const tokenEmail = (userRecord.email || '').toLowerCase().trim();
  const emailVerified = Boolean(userRecord.emailVerified);

  if (tokenEmail !== allowedAdminEmail) {
    return {
      ok: false,
      status: 403,
      message: '신나라패키지 관리자 권한이 부여되지 않은 계정입니다.',
    };
  }

  if (!emailVerified) {
    return {
      ok: false,
      status: 403,
      message:
        '이메일 인증(email_verified)이 완료되지 않은 계정입니다. 메일함에서 인증 링크를 클릭한 후 다시 시도해 주세요.',
    };
  }

  return {
    ok: true,
    status: 200,
    idToken,
    uid: userRecord.localId || '',
    email: tokenEmail,
    emailVerified: true,
  };
}

/**
 * Validates actual image binary signature (magic bytes) and declared MIME type.
 */
export function detectAllowedImageFormat(
  buffer: Buffer,
  declaredMime?: string
): { valid: true; mimeType: AllowedImageMime; ext: 'jpg' | 'png' | 'webp' } | { valid: false; message: string } {
  if (buffer.length < 12) {
    return { valid: false, message: '유효한 이미지 파일이 아닙니다. (파일 크기 부족)' };
  }

  let detectedMime: AllowedImageMime | null = null;
  let ext: 'jpg' | 'png' | 'webp' | null = null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    detectedMime = 'image/jpeg';
    ext = 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    detectedMime = 'image/png';
    ext = 'png';
  }
  // WebP: RIFF....WEBP
  else if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    detectedMime = 'image/webp';
    ext = 'webp';
  }

  if (!detectedMime || !ext) {
    return {
      valid: false,
      message: 'JPG, PNG, WebP 형식의 실제 이미지 파일만 업로드할 수 있습니다.',
    };
  }

  if (declaredMime) {
    const normalizedDeclared = declaredMime.toLowerCase().trim() === 'image/jpg'
      ? 'image/jpeg'
      : declaredMime.toLowerCase().trim();
    if (normalizedDeclared && normalizedDeclared !== detectedMime) {
      return {
        valid: false,
        message: '파일 확장자/형식이 실제 이미지 내용과 일치하지 않습니다. JPG, PNG, WebP 파일을 확인해 주세요.',
      };
    }
  }

  return { valid: true, mimeType: detectedMime, ext };
}

export function sanitizePortfolioId(rawId: string | undefined): string | null {
  const trimmed = (rawId || '').trim();
  if (!trimmed) return null;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function sanitizeStorageObjectPath(rawPath: string | undefined): string | null {
  const trimmed = (rawPath || '').trim();
  if (!trimmed.startsWith('portfolio/')) return null;
  if (trimmed.includes('..') || trimmed.includes('\\')) return null;
  if (!/^portfolio\/[a-zA-Z0-9_-]{1,128}\/[a-zA-Z0-9_.-]{1,160}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function buildFirebaseStorageUrl(bucket: string, objectPath: string, token?: string): string {
  const baseUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectPath)}?alt=media`;
  if (token) {
    return `${baseUrl}&token=${encodeURIComponent(token)}`;
  }
  return baseUrl;
}

async function patchStorageDownloadToken(
  bucket: string,
  objectPath: string,
  idToken: string,
  downloadToken: string
): Promise<Response> {
  const metaUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectPath)}`;
  return fetch(metaUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Firebase ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
      },
    }),
  });
}

async function deleteStorageObject(bucket: string, objectPath: string, idToken: string): Promise<void> {
  const deleteUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectPath)}`;
  await fetch(deleteUrl, {
    method: 'DELETE',
    headers: {
      Authorization: `Firebase ${idToken}`,
    },
  }).catch(() => {});
}

/**
 * Uploads validated image bytes to Firebase Storage using the verified admin's Firebase ID Token.
 * - Published items receive a download token URL for visitor display.
 * - Private items revoke the download token so only authenticated admins (via Storage Rules) can access the file.
 */
export async function uploadPortfolioImageToStorage(params: {
  idToken: string;
  portfolioId: string;
  buffer: Buffer;
  mimeType: AllowedImageMime;
  ext: 'jpg' | 'png' | 'webp';
  isPublished: boolean;
}): Promise<{ ok: true; imageUrl: string; imagePath: string } | { ok: false; status: number; message: string }> {
  const bucket = getFirebaseStorageBucket();
  if (!bucket) {
    return {
      ok: false,
      status: 500,
      message: '서버 환경변수(FIREBASE_STORAGE_BUCKET 또는 VITE_FIREBASE_STORAGE_BUCKET)가 설정되지 않았습니다.',
    };
  }

  const objectPath = `portfolio/${params.portfolioId}/${Date.now()}-${crypto.randomUUID()}.${params.ext}`;
  const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?uploadType=media&name=${encodeURIComponent(objectPath)}`;

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Firebase ${params.idToken}`,
      'Content-Type': params.mimeType,
    },
    body: new Uint8Array(params.buffer),
  });

  if (!uploadRes.ok) {
    const errBody = (await uploadRes.json().catch(() => ({}))) as StorageObjectResponse;
    const rawMsg = errBody.error?.message || `HTTP ${uploadRes.status}`;
    if (uploadRes.status === 403 || uploadRes.status === 401) {
      return {
        ok: false,
        status: 403,
        message: `Firebase Storage 업로드 권한이 거부되었습니다. Storage 보안 규칙(storage.rules)을 확인해 주세요. (${rawMsg})`,
      };
    }
    return {
      ok: false,
      status: 502,
      message: `Firebase Storage 업로드에 실패했습니다: ${rawMsg}`,
    };
  }

  const uploadedMeta = (await uploadRes.json().catch(() => ({}))) as StorageObjectResponse;

  if (params.isPublished) {
    let token = (uploadedMeta.downloadTokens || '').split(',')[0].trim();
    if (!token) {
      token = crypto.randomUUID();
      const patchRes = await patchStorageDownloadToken(bucket, objectPath, params.idToken, token);
      if (!patchRes.ok) {
        return {
          ok: true,
          imageUrl: buildFirebaseStorageUrl(bucket, objectPath),
          imagePath: objectPath,
        };
      }
    }
    return {
      ok: true,
      imageUrl: buildFirebaseStorageUrl(bucket, objectPath, token),
      imagePath: objectPath,
    };
  }

  // Private portfolio item: revoke public download token so unauthenticated visitors cannot read it
  const revokeRes = await patchStorageDownloadToken(bucket, objectPath, params.idToken, '');
  if (!revokeRes.ok) {
    await deleteStorageObject(bucket, objectPath, params.idToken);
    return {
      ok: false,
      status: 403,
      message: '비공개 사진 접근 제어 설정에 실패했습니다. Firebase Storage 보안 규칙(storage.rules)을 확인해 주세요.',
    };
  }

  return {
    ok: true,
    imageUrl: buildFirebaseStorageUrl(bucket, objectPath),
    imagePath: objectPath,
  };
}

/**
 * Updates Firebase Storage download token visibility when an item is published/unpublished/deleted.
 */
export async function updatePortfolioImageVisibility(params: {
  idToken: string;
  imagePath: string;
  isPublished: boolean;
}): Promise<{ ok: true; imageUrl: string } | { ok: false; status: number; message: string }> {
  const bucket = getFirebaseStorageBucket();
  if (!bucket) {
    return {
      ok: false,
      status: 500,
      message: '서버 환경변수(FIREBASE_STORAGE_BUCKET 또는 VITE_FIREBASE_STORAGE_BUCKET)가 설정되지 않았습니다.',
    };
  }

  const safePath = sanitizeStorageObjectPath(params.imagePath);
  if (!safePath) {
    return {
      ok: false,
      status: 400,
      message: '유효하지 않은 Storage 이미지 경로입니다.',
    };
  }

  const nextToken = params.isPublished ? crypto.randomUUID() : '';
  const patchRes = await patchStorageDownloadToken(bucket, safePath, params.idToken, nextToken);

  if (!patchRes.ok) {
    const errBody = (await patchRes.json().catch(() => ({}))) as StorageObjectResponse;
    return {
      ok: false,
      status: patchRes.status === 404 ? 404 : 403,
      message: `사진 공개 상태 동기화에 실패했습니다: ${errBody.error?.message || `HTTP ${patchRes.status}`}`,
    };
  }

  return {
    ok: true,
    imageUrl: buildFirebaseStorageUrl(bucket, safePath, nextToken || undefined),
  };
}

export async function parseMultipartImageForm(
  rawBody: Buffer,
  contentType: string
): Promise<
  | {
      ok: true;
      fileBuffer: Buffer;
      declaredMime: string;
      portfolioId: string;
      isPublished: boolean;
    }
  | { ok: false; status: number; message: string }
> {
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return {
      ok: false,
      status: 400,
      message: 'multipart/form-data 형식으로 파일을 전송해 주세요.',
    };
  }

  let formData: FormData;
  try {
    const response = new Response(new Uint8Array(rawBody), {
      headers: { 'content-type': contentType },
    });
    formData = await response.formData();
  } catch {
    return {
      ok: false,
      status: 400,
      message: '업로드 요청 본문(multipart/form-data)을 해석할 수 없습니다.',
    };
  }

  const fileEntry = formData.get('file');
  if (!fileEntry || typeof fileEntry === 'string') {
    return {
      ok: false,
      status: 400,
      message: '업로드할 사진 파일이 첨부되지 않았습니다.',
    };
  }

  const arrayBuf = await fileEntry.arrayBuffer();
  const fileBuffer = Buffer.from(arrayBuf);

  if (fileBuffer.length === 0) {
    return {
      ok: false,
      status: 400,
      message: '빈 파일은 업로드할 수 없습니다.',
    };
  }

  if (fileBuffer.length > MAX_IMAGE_SIZE_BYTES) {
    return {
      ok: false,
      status: 413,
      message: '사진 파일 용량은 최대 5MB까지 업로드할 수 있습니다.',
    };
  }

  const rawPortfolioId = formData.get('portfolioId');
  const portfolioId = sanitizePortfolioId(typeof rawPortfolioId === 'string' ? rawPortfolioId : '') || crypto.randomUUID();
  const rawPublished = formData.get('isPublished');
  const isPublished = rawPublished === 'true';

  return {
    ok: true,
    fileBuffer,
    declaredMime: fileEntry.type || '',
    portfolioId,
    isPublished,
  };
}
