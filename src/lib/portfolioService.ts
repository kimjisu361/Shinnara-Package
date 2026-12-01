import {
  collection,
  doc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  query,
  where,
  deleteDoc,
} from 'firebase/firestore';
import { db, auth, firebaseConfig, isFirebaseConfigured, ADMIN_ALLOWED_EMAIL } from './firebase';
import { PortfolioItem, ArchiveItem } from '../types';
import { ARCHIVE_SAMPLES } from '../data/content';
import { formatPublicPortfolioItem } from './portfolioCopy';

export const PORTFOLIO_COLLECTION = 'portfolio';
export const MAX_PORTFOLIO_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
export const ALLOWED_PORTFOLIO_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Pre-flight client verification for administrative portfolio operations.
 *
 * [CRITICAL SECURITY ARCHITECTURE]:
 * This client-side verification provides immediate UX feedback and guards against unintentional calls,
 * but client-side code ALONE CANNOT guarantee database security.
 * Real data protection and access control are strictly enforced server-side by Firestore Security Rules
 * (firestore.rules) and authenticated server API routes (Cloudinary uploads and visibility-checked image proxy).
 */
export const assertAdminClientPermission = async (): Promise<void> => {
  if (!isFirebaseConfigured() || !db || !auth) {
    throw new Error('Firebase 서비스가 정상적으로 초기화되지 않았습니다.');
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('관리자 로그인이 필요합니다. (인증 세션 없음)');
  }

  const email = (currentUser.email || '').toLowerCase().trim();
  const targetAdmin = (ADMIN_ALLOWED_EMAIL || 'rlawltn2232@gmail.com').toLowerCase().trim();

  if (email !== targetAdmin) {
    throw new Error(`관리자 권한이 부여되지 않은 계정입니다: ${email || '이메일 없음'}`);
  }

  if (!currentUser.emailVerified) {
    throw new Error('이메일 인증이 완료되지 않았습니다. 메일함에서 인증 링크를 클릭한 후 다시 시도해 주세요.');
  }
};

/**
 * Client-side pre-validation for portfolio photo attachments (JPG, PNG, WebP, max 5MB).
 * Note: The server upload endpoint independently enforces MIME, magic bytes, and size limits.
 */
export const validatePortfolioImageFile = (file: File): string | null => {
  if (!file) {
    return '첨부할 파일을 선택해 주세요.';
  }

  const mime = (file.type || '').toLowerCase().trim();
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
  const normalizedMime = mime === 'image/jpg' ? 'image/jpeg' : mime;

  const isMimeOk = normalizedMime
    ? ALLOWED_PORTFOLIO_IMAGE_TYPES.includes(normalizedMime)
    : allowedExts.includes(ext);

  if (!isMimeOk || (ext && !allowedExts.includes(ext))) {
    return 'JPG, PNG, WebP 형식의 이미지 파일만 첨부할 수 있습니다.';
  }

  if (file.size <= 0) {
    return '빈 파일은 첨부할 수 없습니다.';
  }

  if (file.size > MAX_PORTFOLIO_IMAGE_BYTES) {
    return '사진 파일 용량은 최대 5MB까지 첨부할 수 있습니다.';
  }

  return null;
};

/**
 * Generates a pre-assigned Firestore document ID for a new portfolio item.
 */
export const generatePortfolioId = (): string => {
  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }
  return doc(collection(db, PORTFOLIO_COLLECTION)).id;
};

interface AdminApiParsedResult {
  status: number;
  contentType: string;
  data: Record<string, any>;
}

const buildNonJsonDiagnosticMessage = (
  endpoint: string,
  status: number,
  contentType: string,
  rawText: string,
  responseUrl?: string,
  redirected?: boolean
): string => {
  const trimmed = rawText.trim();
  const titleMatch = trimmed.match(/<title[^>]*>([^<]+)<\/title>/i);
  const htmlTitle = titleMatch ? titleMatch[1].trim() : '';
  const singleLineSnippet = trimmed.replace(/\s+/g, ' ').slice(0, 140);
  const ctLabel = contentType || '알 수 없음';
  const urlDetail = responseUrl ? `, 응답 URL: ${responseUrl}${redirected ? ' (리다이렉트됨)' : ''}` : '';

  const isHtml =
    contentType.toLowerCase().includes('text/html') ||
    /^(<!doctype|<html|<head|<body)/i.test(trimmed);

  if (isHtml) {
    if (htmlTitle.toLowerCase().includes('cookie check') || trimmed.includes('__cookie_check') || (responseUrl && responseUrl.includes('__cookie_check'))) {
      return `${endpoint} 요청이 JSON 대신 미리보기 인증 확인 HTML('${htmlTitle || 'Cookie check'}')을 반환했습니다. (HTTP ${status}, Content-Type: ${ctLabel}${urlDetail}) — AI Studio 미리보기 인증 쿠키 또는 iframe 세션 문제이므로 미리보기 페이지를 새 탭에서 직접 열어 로그인한 뒤 다시 시도해 주세요.`;
    }
    if (trimmed.includes('warmup') || htmlTitle.toLowerCase().includes('warming up')) {
      return `${endpoint} 요청 중 서버 준비 페이지(HTML)가 반환되었습니다. (HTTP ${status}, Content-Type: ${ctLabel}${urlDetail}) — 잠시 후 다시 시도해 주세요.`;
    }
    return `${endpoint} 요청이 API JSON 대신 HTML 페이지${htmlTitle ? `('${htmlTitle}')` : ''}를 반환했습니다. (HTTP ${status}, Content-Type: ${ctLabel}${urlDetail}) — 서버 API 라우팅(/api/admin/*) 연결을 확인해 주세요.`;
  }

  return `${endpoint} 응답을 JSON으로 해석할 수 없습니다. (HTTP ${status}, Content-Type: ${ctLabel}${urlDetail}${singleLineSnippet ? `, 본문: ${singleLineSnippet}` : ''})`;
};

const parseAdminApiJson = async (
  res: Response,
  endpoint: string
): Promise<AdminApiParsedResult> => {
  const contentType = (res.headers.get('content-type') || '').trim();
  const rawText = await res.text();
  const responseUrl = res.url || '';
  const redirected = Boolean(res.redirected);

  if (!rawText.trim()) {
    throw new Error(
      `${endpoint} 응답 본문이 비어 있습니다. (HTTP ${res.status}, Content-Type: ${contentType || '없음'}${responseUrl ? `, 응답 URL: ${responseUrl}` : ''})`
    );
  }

  const isHtml =
    contentType.toLowerCase().includes('text/html') ||
    /^\s*(<!doctype|<html|<head|<body)/i.test(rawText);
  if (isHtml) {
    throw new Error(
      buildNonJsonDiagnosticMessage(endpoint, res.status, contentType, rawText, responseUrl, redirected)
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(
      buildNonJsonDiagnosticMessage(endpoint, res.status, contentType, rawText, responseUrl, redirected)
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(
      `${endpoint} 응답 형식이 올바른 JSON 객체가 아닙니다. (HTTP ${res.status}, Content-Type: ${contentType || '없음'})`
    );
  }

  return {
    status: res.status,
    contentType,
    data: parsed as Record<string, any>,
  };
};

/**
 * Uploads a validated portfolio photo to Cloudinary through the authenticated server API (/api/admin/upload).
 */
export const uploadPortfolioImage = async (params: {
  file: File;
  portfolioId: string;
  isPublished: boolean;
}): Promise<{
  imageUrl: string;
  cloudinaryPublicId: string;
  cloudinaryFormat: string;
  cloudinaryVersion?: number;
}> => {
  await assertAdminClientPermission();

  const validationError = validatePortfolioImageFile(params.file);
  if (validationError) {
    throw new Error(validationError);
  }

  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('관리자 인증 세션을 확인할 수 없습니다. 다시 로그인해 주세요.');
  }

  const idToken = await currentUser.getIdToken();
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('portfolioId', params.portfolioId);
  formData.append('isPublished', params.isPublished ? 'true' : 'false');

  const endpoint = '/api/admin/upload';
  const res = await fetch(endpoint, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    body: formData,
  });

  const { status, contentType, data } = await parseAdminApiJson(res, `POST ${endpoint}`);

  if (!res.ok || data.ok !== true) {
    throw new Error(
      (typeof data.message === 'string' && data.message) ||
        `사진 업로드에 실패했습니다. (POST ${endpoint} · HTTP ${status}, Content-Type: ${contentType || '없음'})`
    );
  }

  if (
    typeof data.imageUrl !== 'string' ||
    !data.imageUrl.trim() ||
    typeof data.cloudinaryPublicId !== 'string' ||
    !data.cloudinaryPublicId.trim()
  ) {
    throw new Error(
      `POST ${endpoint} 응답에 필수 필드(imageUrl, cloudinaryPublicId)가 누락되었습니다. (HTTP ${status}, Content-Type: ${contentType || '없음'})`
    );
  }

  return {
    imageUrl: data.imageUrl.trim(),
    cloudinaryPublicId: data.cloudinaryPublicId.trim(),
    cloudinaryFormat: typeof data.cloudinaryFormat === 'string' ? data.cloudinaryFormat.trim() : 'png',
    cloudinaryVersion: typeof data.cloudinaryVersion === 'number' ? data.cloudinaryVersion : undefined,
  };
};

/**
 * Legacy helper: synchronizes pre-existing Firebase Storage download token visibility when needed.
 */
export const syncPortfolioImageVisibility = async (params: {
  imagePath: string;
  isPublished: boolean;
}): Promise<string | null> => {
  if (!params.imagePath) return null;
  await assertAdminClientPermission();

  const currentUser = auth?.currentUser;
  if (!currentUser) return null;

  const idToken = await currentUser.getIdToken();
  const endpoint = '/api/admin/portfolio/image-visibility';
  const res = await fetch(endpoint, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      imagePath: params.imagePath,
      isPublished: params.isPublished,
    }),
  });

  const { status, contentType, data } = await parseAdminApiJson(res, `POST ${endpoint}`);

  if (!res.ok || data.ok !== true) {
    throw new Error(
      (typeof data.message === 'string' && data.message) ||
        `사진 공개 상태 동기화에 실패했습니다. (POST ${endpoint} · HTTP ${status}, Content-Type: ${contentType || '없음'})`
    );
  }

  if (typeof data.imageUrl !== 'string' || !data.imageUrl.trim()) {
    throw new Error(
      `POST ${endpoint} 응답에 필수 필드(imageUrl)가 누락되었습니다. (HTTP ${status}, Content-Type: ${contentType || '없음'})`
    );
  }

  return data.imageUrl.trim();
};

/**
 * Normalizes Firestore document data into a strongly typed PortfolioItem.
 */
export const normalizePortfolioItem = (id: string, data: any): PortfolioItem => {
  const isLegacy = data.is_published === undefined || data.is_deleted === undefined;
  const rawWorkMonth = data.workMonth || data.workDate || data.workedAt || '';
  const rawQty = data.quantityLabel || data.quantity || '';

  return {
    id,
    title: String(data.title || ''),
    category: String(data.category || 'PHOTOCARD'),
    goodsType: String(data.goodsType || ''),
    packMethod: String(data.packMethod || ''),
    description: String(data.description || ''),
    workMonth: typeof rawWorkMonth === 'string' && rawWorkMonth.trim() ? rawWorkMonth.trim() : undefined,
    quantityLabel: typeof rawQty === 'string' || typeof rawQty === 'number'
      ? (String(rawQty).trim() || undefined)
      : undefined,
    imageUrl: data.imageUrl ? String(data.imageUrl).trim() : undefined,
    imagePath: data.imagePath ? String(data.imagePath).trim() : undefined,
    cloudinaryPublicId: data.cloudinaryPublicId ? String(data.cloudinaryPublicId).trim() : undefined,
    cloudinaryFormat: data.cloudinaryFormat ? String(data.cloudinaryFormat).trim() : undefined,
    cloudinaryVersion: typeof data.cloudinaryVersion === 'number' ? data.cloudinaryVersion : undefined,
    order: typeof data.order === 'number' ? data.order : 0,
    is_published: data.is_published === true,
    is_deleted: data.is_deleted === true,
    isLegacyDocument: isLegacy,
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt || new Date().toISOString(),
  };
};

export type PublicPortfolioFetchResult =
  | { status: 'ok'; items: PortfolioItem[] }
  | { status: 'error'; items: null; reason: string };

const decodeFirestoreRestValue = (val: Record<string, any> | undefined): any => {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  return undefined;
};

const fetchPublicPortfolioViaRest = async (projectId: string): Promise<PortfolioItem[]> => {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:runQuery`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: PORTFOLIO_COLLECTION }],
        where: {
          compositeFilter: {
            op: 'AND',
            filters: [
              { fieldFilter: { field: { fieldPath: 'is_published' }, op: 'EQUAL', value: { booleanValue: true } } },
              { fieldFilter: { field: { fieldPath: 'is_deleted' }, op: 'EQUAL', value: { booleanValue: false } } },
            ],
          },
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Firestore REST HTTP ${res.status}`);
  }

  const rows = (await res.json()) as Array<{
    document?: { name?: string; fields?: Record<string, any> };
  }>;

  const items: PortfolioItem[] = [];
  for (const row of rows) {
    if (!row.document?.fields || !row.document.name) continue;
    const docId = row.document.name.split('/').pop() || '';
    const decoded: Record<string, any> = {};
    for (const [key, rawVal] of Object.entries(row.document.fields)) {
      decoded[key] = decodeFirestoreRestValue(rawVal);
    }
    const normalized = normalizePortfolioItem(docId, decoded);
    if (normalized.is_published === true && normalized.is_deleted === false) {
      items.push(formatPublicPortfolioItem(normalized));
    }
  }

  items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return items;
};

/**
 * Fetches published and non-deleted portfolio items for public visitors with explicit
 * distinction between empty results (`status: 'ok', items: []`) and failures (`status: 'error'`).
 * Falls back to Firestore REST read when client SDK db is uninitialized (e.g. missing Web API key)
 * while projectId is configured. Security rules enforce `is_published == true && is_deleted == false` on both paths.
 */
export const fetchPublicPortfolioDetailed = async (): Promise<PublicPortfolioFetchResult> => {
  if (isFirebaseConfigured() && db) {
    try {
      const colRef = collection(db, PORTFOLIO_COLLECTION);
      const q = query(
        colRef,
        where('is_published', '==', true),
        where('is_deleted', '==', false)
      );

      const snapshot = await getDocs(q);
      const items: PortfolioItem[] = [];
      snapshot.forEach((docSnap) => {
        const item = normalizePortfolioItem(docSnap.id, docSnap.data());
        if (item.is_published === true && item.is_deleted === false) {
          items.push(formatPublicPortfolioItem(item));
        }
      });

      items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      return { status: 'ok', items };
    } catch (error) {
      console.warn('[fetchPublicPortfolio] Firestore SDK query failed:', error);
      // Try REST fallback if projectId is available before declaring failure
      if (firebaseConfig.projectId) {
        try {
          const restItems = await fetchPublicPortfolioViaRest(firebaseConfig.projectId);
          return { status: 'ok', items: restItems };
        } catch (restErr) {
          console.warn('[fetchPublicPortfolio] REST fallback also failed:', restErr);
        }
      }
      return {
        status: 'error',
        items: null,
        reason: error instanceof Error ? error.message : 'Firestore 조회 실패',
      };
    }
  }

  if (firebaseConfig.projectId) {
    try {
      const restItems = await fetchPublicPortfolioViaRest(firebaseConfig.projectId);
      return { status: 'ok', items: restItems };
    } catch (error) {
      console.warn('[fetchPublicPortfolio] Firestore REST query failed:', error);
      return {
        status: 'error',
        items: null,
        reason: error instanceof Error ? error.message : 'Firestore REST 조회 실패',
      };
    }
  }

  return {
    status: 'error',
    items: null,
    reason: 'Firebase 프로젝트 설정(projectId)이 누락되었습니다.',
  };
};

/**
 * Fetches published and non-deleted portfolio items for public visitors.
 */
export const fetchPublicPortfolio = async (): Promise<PortfolioItem[] | null> => {
  const result = await fetchPublicPortfolioDetailed();
  return result.status === 'ok' ? result.items : null;
};

/**
 * Fetches all portfolio items for authorized administrators.
 */
export const fetchAdminPortfolio = async (includeDeleted: boolean = true): Promise<PortfolioItem[]> => {
  await assertAdminClientPermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }

  const colRef = collection(db, PORTFOLIO_COLLECTION);
  const snapshot = await getDocs(colRef);

  const items: PortfolioItem[] = [];
  snapshot.forEach((docSnap) => {
    const item = normalizePortfolioItem(docSnap.id, docSnap.data());
    if (includeDeleted || !item.is_deleted) {
      items.push(item);
    }
  });

  items.sort((a, b) => {
    if (a.order !== b.order) {
      return (a.order ?? 0) - (b.order ?? 0);
    }
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });

  return items;
};

/**
 * Creates a new portfolio item in Firestore (supports optional pre-generated customId).
 */
export const createPortfolioItem = async (
  itemData: Omit<PortfolioItem, 'id' | 'createdAt' | 'updatedAt' | 'isLegacyDocument'>,
  customId?: string
): Promise<string> => {
  await assertAdminClientPermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }

  const now = new Date().toISOString();
  const payload: Record<string, any> = {
    title: itemData.title.trim(),
    category: itemData.category.trim(),
    goodsType: itemData.goodsType.trim(),
    packMethod: itemData.packMethod.trim(),
    description: itemData.description.trim(),
    imageUrl: itemData.imageUrl ? itemData.imageUrl.trim() : '',
    order: Number(itemData.order) || 0,
    is_published: Boolean(itemData.is_published),
    is_deleted: false,
    createdAt: now,
    updatedAt: now,
  };

  if (itemData.imagePath) {
    payload.imagePath = itemData.imagePath.trim();
  }
  if (itemData.cloudinaryPublicId) {
    payload.cloudinaryPublicId = itemData.cloudinaryPublicId.trim();
  }
  if (itemData.cloudinaryFormat) {
    payload.cloudinaryFormat = itemData.cloudinaryFormat.trim();
  }
  if (typeof itemData.cloudinaryVersion === 'number') {
    payload.cloudinaryVersion = itemData.cloudinaryVersion;
  }

  if (customId) {
    const docRef = doc(db, PORTFOLIO_COLLECTION, customId);
    await setDoc(docRef, payload);
    return customId;
  }

  const colRef = collection(db, PORTFOLIO_COLLECTION);
  const docRef = await addDoc(colRef, payload);
  return docRef.id;
};

/**
 * Updates an existing portfolio item in Firestore.
 */
export const updatePortfolioItem = async (
  id: string,
  updates: Partial<Omit<PortfolioItem, 'id' | 'createdAt' | 'isLegacyDocument'>>
): Promise<void> => {
  await assertAdminClientPermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }

  const docRef = doc(db, PORTFOLIO_COLLECTION, id);
  const payload: Record<string, any> = {
    updatedAt: new Date().toISOString(),
  };

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      payload[key] = value;
    }
  }

  if (typeof payload.title === 'string') payload.title = payload.title.trim();
  if (typeof payload.imageUrl === 'string') payload.imageUrl = payload.imageUrl.trim();
  if (typeof payload.imagePath === 'string') payload.imagePath = payload.imagePath.trim();
  if (typeof payload.cloudinaryPublicId === 'string') payload.cloudinaryPublicId = payload.cloudinaryPublicId.trim();
  if (typeof payload.cloudinaryFormat === 'string') payload.cloudinaryFormat = payload.cloudinaryFormat.trim();
  if (typeof payload.order === 'number') payload.order = Number(payload.order);

  await updateDoc(docRef, payload);
};

/**
 * Toggles the public publication state of an item.
 * Cloudinary items dynamically check Firestore visibility via `/api/portfolio/image`.
 * Pre-existing Firebase Storage items fall back to legacy visibility token sync.
 */
export const togglePortfolioPublish = async (
  id: string,
  currentPublished: boolean,
  imagePath?: string,
  cloudinaryPublicId?: string
): Promise<{ is_published: boolean; imageUrl?: string }> => {
  await assertAdminClientPermission();
  const newStatus = !currentPublished;

  let syncedImageUrl: string | undefined;
  if (!cloudinaryPublicId && imagePath) {
    const nextUrl = await syncPortfolioImageVisibility({
      imagePath,
      isPublished: newStatus,
    });
    if (nextUrl) syncedImageUrl = nextUrl;
  }

  const updates: Partial<Omit<PortfolioItem, 'id' | 'createdAt' | 'isLegacyDocument'>> = {
    is_published: newStatus,
  };
  if (syncedImageUrl !== undefined) {
    updates.imageUrl = syncedImageUrl;
  }

  await updatePortfolioItem(id, updates);
  return { is_published: newStatus, imageUrl: syncedImageUrl };
};

/**
 * Soft deletes an item by setting is_deleted: true and is_published: false.
 * Cloudinary image access is immediately blocked by `/api/portfolio/image`.
 */
export const softDeletePortfolioItem = async (
  id: string,
  imagePath?: string,
  cloudinaryPublicId?: string
): Promise<string | undefined> => {
  await assertAdminClientPermission();

  let syncedImageUrl: string | undefined;
  if (!cloudinaryPublicId && imagePath) {
    const nextUrl = await syncPortfolioImageVisibility({
      imagePath,
      isPublished: false,
    });
    if (nextUrl) syncedImageUrl = nextUrl;
  }

  const updates: Partial<Omit<PortfolioItem, 'id' | 'createdAt' | 'isLegacyDocument'>> = {
    is_deleted: true,
    is_published: false,
  };
  if (syncedImageUrl !== undefined) {
    updates.imageUrl = syncedImageUrl;
  }

  await updatePortfolioItem(id, updates);
  return syncedImageUrl;
};

/**
 * Restores a soft-deleted item with explicit publication choice.
 */
export const restorePortfolioItem = async (
  id: string,
  publishOption: 'keep_private' | 'publish' = 'keep_private',
  imagePath?: string,
  cloudinaryPublicId?: string
): Promise<string | undefined> => {
  await assertAdminClientPermission();
  const isPublished = publishOption === 'publish';

  let syncedImageUrl: string | undefined;
  if (!cloudinaryPublicId && imagePath) {
    const nextUrl = await syncPortfolioImageVisibility({
      imagePath,
      isPublished,
    });
    if (nextUrl) syncedImageUrl = nextUrl;
  }

  const updates: Partial<Omit<PortfolioItem, 'id' | 'createdAt' | 'isLegacyDocument'>> = {
    is_deleted: false,
    is_published: isPublished,
  };
  if (syncedImageUrl !== undefined) {
    updates.imageUrl = syncedImageUrl;
  }

  await updatePortfolioItem(id, updates);
  return syncedImageUrl;
};

/**
 * Hard deletes a document (Admin only, reserved for permanent purge).
 */
export const hardDeletePortfolioItem = async (id: string): Promise<void> => {
  await assertAdminClientPermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }
  const docRef = doc(db, PORTFOLIO_COLLECTION, id);
  await deleteDoc(docRef);
};

/**
 * Convenience helper to seed Firestore portfolio collection from 4 reference spec sample items.
 */
export const seedInitialPortfolioFromSamples = async (): Promise<number> => {
  await assertAdminClientPermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }

  const sampleItemsToSeed = ARCHIVE_SAMPLES.slice(0, 4);

  let count = 0;
  for (let i = 0; i < sampleItemsToSeed.length; i++) {
    const s = sampleItemsToSeed[i];
    await createPortfolioItem({
      title: `[예시 규격] ${s.title}`,
      category: s.category,
      goodsType: s.goodsType,
      packMethod: s.packMethod,
      description: `※ 본 사양은 실제 고객 작업 사례가 아닌 신나라패키지의 대표적인 포장 규격 및 방식을 안내하기 위한 예시 데이터(스튜디오 샘플)입니다.\n\n${s.description}`,
      imageUrl: '',
      order: i + 1,
      is_published: false,
      is_deleted: false,
    });
    count++;
  }

  return count;
};

/**
 * Maps a PortfolioItem into an ArchiveItem format for unified display in visitor galleries.
 */
export const mapPortfolioToArchiveItem = (item: PortfolioItem): ArchiveItem => {
  return {
    id: item.id,
    title: item.title,
    category: item.category as any,
    goodsType: item.goodsType,
    packMethod: item.packMethod,
    description: item.description,
    workMonth: item.workMonth,
    quantityLabel: item.quantityLabel,
    isSample: !item.imageUrl,
    accentColor: '#4A2E1B',
    imageUrl: item.imageUrl,
    order: item.order,
    is_published: item.is_published,
    is_deleted: item.is_deleted,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};
