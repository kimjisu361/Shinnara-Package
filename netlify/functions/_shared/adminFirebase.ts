import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';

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

export function getCloudinaryConfig():
  | { ok: true; cloudName: string; apiKey: string; apiSecret: string }
  | { ok: false; message: string } {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

  const missing: string[] = [];
  if (!cloudName) missing.push('CLOUDINARY_CLOUD_NAME');
  if (!apiKey) missing.push('CLOUDINARY_API_KEY');
  if (!apiSecret) missing.push('CLOUDINARY_API_SECRET');

  if (missing.length > 0) {
    return {
      ok: false,
      message: `서버 환경변수(${missing.join(', ')})가 설정되지 않았습니다.`,
    };
  }

  return { ok: true, cloudName, apiKey, apiSecret };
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

export function sanitizeCloudinaryPublicId(rawPublicId: string | undefined, expectedPortfolioId?: string): string | null {
  const trimmed = (rawPublicId || '').trim();
  if (!trimmed || trimmed.includes('..') || trimmed.includes('\\')) return null;

  if (expectedPortfolioId) {
    const expectedPrefix = `shinnara-package/portfolio/${expectedPortfolioId}/`;
    if (!trimmed.startsWith(expectedPrefix)) {
      return null;
    }
  }

  if (!/^shinnara-package\/portfolio\/[a-zA-Z0-9_-]{1,128}\/[a-zA-Z0-9_-]{1,160}$/.test(trimmed)) {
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

/**
 * Uploads validated image bytes to Cloudinary with `type: 'authenticated'`
 * so direct unauthenticated Cloudinary URLs are blocked and access is gated via `/api/portfolio/image`.
 */
export async function uploadPortfolioImageToCloudinary(params: {
  portfolioId: string;
  buffer: Buffer;
  ext: 'jpg' | 'png' | 'webp';
}): Promise<
  | {
      ok: true;
      imageUrl: string;
      cloudinaryPublicId: string;
      cloudinaryFormat: string;
      cloudinaryVersion: number;
    }
  | { ok: false; status: number; message: string }
> {
  const cfg = getCloudinaryConfig();
  if (!cfg.ok) {
    return {
      ok: false,
      status: 500,
      message: cfg.message,
    };
  }

  const safePortfolioId = sanitizePortfolioId(params.portfolioId);
  if (!safePortfolioId) {
    return {
      ok: false,
      status: 400,
      message: '유효하지 않은 작업 사례 ID입니다.',
    };
  }

  cloudinary.config({
    cloud_name: cfg.cloudName,
    api_key: cfg.apiKey,
    api_secret: cfg.apiSecret,
    secure: true,
  });

  const folder = `shinnara-package/portfolio/${safePortfolioId}`;
  const assetName = `${Date.now()}-${crypto.randomUUID()}`;

  try {
    const uploadResult = await new Promise<{
      public_id: string;
      format?: string;
      version?: number;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          type: 'authenticated',
          folder,
          public_id: assetName,
          format: params.ext,
          overwrite: false,
        },
        (error, result) => {
          if (error || !result?.public_id) {
            reject(new Error(error?.message || 'Cloudinary 업로드 응답이 올바르지 않습니다.'));
            return;
          }
          resolve({
            public_id: result.public_id,
            format: result.format,
            version: result.version,
          });
        }
      );
      stream.end(params.buffer);
    });

    const format = (uploadResult.format || params.ext).toLowerCase();
    const version = typeof uploadResult.version === 'number' ? uploadResult.version : Math.floor(Date.now() / 1000);
    const imageUrl = `/api/portfolio/image?portfolioId=${encodeURIComponent(safePortfolioId)}&v=${Date.now()}`;

    return {
      ok: true,
      imageUrl,
      cloudinaryPublicId: uploadResult.public_id,
      cloudinaryFormat: format,
      cloudinaryVersion: version,
    };
  } catch (error) {
    const rawMsg = error instanceof Error ? error.message : '알 수 없는 오류';
    return {
      ok: false,
      status: 502,
      message: `Cloudinary 사진 업로드에 실패했습니다: ${rawMsg}`,
    };
  }
}

function decodeFirestoreRestValue(val: Record<string, any> | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  return undefined;
}

/**
 * Fetches portfolio item visibility and Cloudinary identifier from Firestore REST API.
 * - Without `adminIdToken`, Firestore Security Rules allow reading only published & non-deleted documents.
 * - With a verified `adminIdToken`, admins can read private or deleted documents as well.
 */
export async function getPortfolioCloudinaryMeta(params: {
  portfolioId: string;
  adminIdToken?: string;
}): Promise<
  | {
      ok: true;
      publicId: string;
      format: string;
      isPublished: boolean;
      isDeleted: boolean;
    }
  | { ok: false; status: number; message: string }
> {
  const safeId = sanitizePortfolioId(params.portfolioId);
  if (!safeId) {
    return { ok: false, status: 400, message: '유효하지 않은 portfolioId입니다.' };
  }

  const projectId = getFirebaseProjectId();
  if (!projectId) {
    return {
      ok: false,
      status: 500,
      message: '서버 환경변수(FIREBASE_PROJECT_ID 또는 VITE_FIREBASE_PROJECT_ID)가 설정되지 않았습니다.',
    };
  }

  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/portfolio/${encodeURIComponent(safeId)}`;
  const headers: Record<string, string> = {};
  if (params.adminIdToken) {
    headers.Authorization = `Bearer ${params.adminIdToken}`;
  }

  const res = await fetch(docUrl, { method: 'GET', headers });
  if (res.status === 401 || res.status === 403) {
    return {
      ok: false,
      status: 403,
      message: '비공개 또는 삭제된 작업 사례의 사진은 관리자만 볼 수 있습니다.',
    };
  }
  if (res.status === 404) {
    return {
      ok: false,
      status: 404,
      message: '해당 작업 사례를 찾을 수 없습니다.',
    };
  }
  if (!res.ok) {
    return {
      ok: false,
      status: 502,
      message: `Firestore 작업 사례 확인 중 오류가 발생했습니다. (HTTP ${res.status})`,
    };
  }

  const docData = (await res.json()) as { fields?: Record<string, Record<string, any>> };
  const fields = docData.fields || {};
  const isPublished = decodeFirestoreRestValue(fields.is_published) === true;
  const isDeleted = decodeFirestoreRestValue(fields.is_deleted) === true;

  // Enforce public visibility gate for non-admin callers
  if (!params.adminIdToken && (!isPublished || isDeleted)) {
    return {
      ok: false,
      status: 403,
      message: '비공개 또는 삭제된 작업 사례의 사진은 관리자만 볼 수 있습니다.',
    };
  }

  const rawPublicId = String(decodeFirestoreRestValue(fields.cloudinaryPublicId) || '');
  const safePublicId = sanitizeCloudinaryPublicId(rawPublicId, safeId);
  if (!safePublicId) {
    return {
      ok: false,
      status: 404,
      message: '연결된 Cloudinary 사진 식별자를 찾을 수 없습니다.',
    };
  }

  const rawFormat = String(decodeFirestoreRestValue(fields.cloudinaryFormat) || 'png')
    .toLowerCase()
    .trim();
  const format = ['jpg', 'jpeg', 'png', 'webp'].includes(rawFormat) ? rawFormat : 'png';

  return {
    ok: true,
    publicId: safePublicId,
    format,
    isPublished,
    isDeleted,
  };
}

export function buildShortLivedCloudinaryDownloadUrl(params: {
  publicId: string;
  format: string;
  expiresInSeconds?: number;
}): { ok: true; url: string } | { ok: false; status: number; message: string } {
  const cfg = getCloudinaryConfig();
  if (!cfg.ok) {
    return { ok: false, status: 500, message: cfg.message };
  }

  cloudinary.config({
    cloud_name: cfg.cloudName,
    api_key: cfg.apiKey,
    api_secret: cfg.apiSecret,
    secure: true,
  });

  const ttl = Math.max(15, Math.min(120, params.expiresInSeconds ?? 60));
  const expiresAt = Math.floor(Date.now() / 1000) + ttl;
  const url = cloudinary.utils.private_download_url(params.publicId, params.format, {
    type: 'authenticated',
    expires_at: expiresAt,
  });

  return { ok: true, url };
}

export async function fetchCloudinaryAuthenticatedImage(params: {
  publicId: string;
  format: string;
}): Promise<
  | { ok: true; buffer: Buffer; contentType: string; signedUrl: string }
  | { ok: false; status: number; message: string }
> {
  const signed = buildShortLivedCloudinaryDownloadUrl({
    publicId: params.publicId,
    format: params.format,
    expiresInSeconds: 60,
  });
  if (!signed.ok) return signed;

  const imgRes = await fetch(signed.url, { method: 'GET' });
  if (!imgRes.ok) {
    return {
      ok: false,
      status: imgRes.status === 404 ? 404 : 502,
      message: `Cloudinary 이미지를 불러오지 못했습니다. (HTTP ${imgRes.status})`,
    };
  }

  const arr = await imgRes.arrayBuffer();
  const buffer = Buffer.from(arr);
  const rawCt = (imgRes.headers.get('content-type') || '').toLowerCase();
  const contentType = rawCt.startsWith('image/')
    ? rawCt
    : params.format === 'png'
    ? 'image/png'
    : params.format === 'webp'
    ? 'image/webp'
    : 'image/jpeg';

  return {
    ok: true,
    buffer,
    contentType,
    signedUrl: signed.url,
  };
}

/**
 * Legacy Firebase Storage visibility sync (retained only for pre-existing Firebase Storage items).
 */
export async function updatePortfolioImageVisibility(params: {
  idToken: string;
  imagePath: string;
  isPublished: boolean;
}): Promise<{ ok: true; imageUrl: string } | { ok: false; status: number; message: string }> {
  const safePath = sanitizeStorageObjectPath(params.imagePath);
  if (!safePath) {
    return {
      ok: false,
      status: 400,
      message: '유효하지 않은 이미지 경로입니다.',
    };
  }

  const bucket = getFirebaseStorageBucket();
  if (!bucket) {
    return {
      ok: false,
      status: 500,
      message: '서버 환경변수(FIREBASE_STORAGE_BUCKET)가 설정되지 않았습니다.',
    };
  }

  const nextToken = params.isPublished ? crypto.randomUUID() : '';
  const metaUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(safePath)}`;
  const patchRes = await fetch(metaUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Firebase ${params.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      metadata: {
        firebaseStorageDownloadTokens: nextToken,
      },
    }),
  });

  if (!patchRes.ok) {
    const errBody = (await patchRes.json().catch(() => ({}))) as StorageObjectResponse;
    return {
      ok: false,
      status: patchRes.status === 404 ? 404 : 403,
      message: `사진 공개 상태 동기화에 실패했습니다: ${errBody.error?.message || `HTTP ${patchRes.status}`}`,
    };
  }

  const baseUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(safePath)}?alt=media`;
  return {
    ok: true,
    imageUrl: nextToken ? `${baseUrl}&token=${encodeURIComponent(nextToken)}` : baseUrl,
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
