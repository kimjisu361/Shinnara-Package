import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import { db, auth, firebaseConfig, isFirebaseConfigured, ADMIN_ALLOWED_EMAIL } from './firebase';
import { verifyAdminWithServer } from './adminAuth';
import { NoticeItem } from '../types';

export const NOTICE_COLLECTION = 'notices';

export const NOTICE_CATEGORY_PRESETS = [
  '공지',
  '휴무·일정',
  '입고·작업',
  '안내',
] as const;

export const MAX_NOTICE_TITLE_LENGTH = 150;
export const MAX_NOTICE_CATEGORY_LENGTH = 40;
export const MAX_NOTICE_CONTENT_LENGTH = 10000;

export const isValidNoticeId = (id: string): boolean =>
  typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id.trim());

/**
 * Formats an ISO timestamp or YYYY-MM-DD date string into `YYYY.MM.DD` (Asia/Seoul).
 */
export const formatNoticeDate = (rawDate?: string): string => {
  if (!rawDate) return '-';
  const trimmed = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed.replace(/-/g, '.');
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed.slice(0, 10).replace(/-/g, '.');
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(parsed);
  const year = parts.find((p) => p.type === 'year')?.value || '';
  const month = parts.find((p) => p.type === 'month')?.value || '';
  const day = parts.find((p) => p.type === 'day')?.value || '';
  if (year && month && day) {
    return `${year}.${month}.${day}`;
  }
  return trimmed.slice(0, 10).replace(/-/g, '.');
};

/**
 * Sorts notices: pinned notices first, then newest `publishedAt` descending, then `createdAt` descending.
 */
export const sortNotices = (items: NoticeItem[]): NoticeItem[] => {
  return [...items].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) {
      return a.is_pinned ? -1 : 1;
    }
    const pubDiff = (b.publishedAt || '').localeCompare(a.publishedAt || '');
    if (pubDiff !== 0) {
      return pubDiff;
    }
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
};

export const normalizeNoticeItem = (id: string, data: Record<string, any>): NoticeItem => {
  const now = new Date().toISOString();
  const createdAt = typeof data.createdAt === 'string' && data.createdAt ? data.createdAt : now;
  const publishedAt =
    typeof data.publishedAt === 'string' && data.publishedAt ? data.publishedAt : createdAt;

  return {
    id,
    category: String(data.category || '공지').trim() || '공지',
    title: String(data.title || '').trim(),
    content: String(data.content || ''),
    is_published: data.is_published === true,
    is_pinned: data.is_pinned === true,
    publishedAt,
    createdAt,
    updatedAt: typeof data.updatedAt === 'string' && data.updatedAt ? data.updatedAt : createdAt,
  };
};

/**
 * Enforces multi-layer administrator verification on every notice save/mutation path:
 * 1. Client Firebase Auth session + designated admin email + emailVerified check
 * 2. Server-side token & role verification via POST /api/admin/verify
 * 3. Server-side Firestore Security Rules (firestore.rules) on the database write itself
 */
export const assertAdminNoticePermission = async (): Promise<void> => {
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
    throw new Error('이메일 인증이 완료되지 않은 계정입니다. 메일함에서 인증 링크를 클릭한 후 다시 시도해 주세요.');
  }

  const idToken = await currentUser.getIdToken();
  const serverResult = await verifyAdminWithServer(idToken);
  if (!serverResult.ok || !serverResult.isAdmin) {
    throw new Error(
      serverResult.message || '서버 측 관리자 권한 검증에 실패하여 저장이 차단되었습니다.'
    );
  }
};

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

const decodeFirestoreFields = (fields: Record<string, any>): Record<string, any> => {
  const decoded: Record<string, any> = {};
  for (const [key, rawVal] of Object.entries(fields)) {
    decoded[key] = decodeFirestoreRestValue(rawVal);
  }
  return decoded;
};

const fetchPublicNoticesViaRest = async (projectId: string): Promise<NoticeItem[]> => {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:runQuery`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: NOTICE_COLLECTION }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'is_published' },
            op: 'EQUAL',
            value: { booleanValue: true },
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

  const items: NoticeItem[] = [];
  for (const row of rows) {
    if (!row.document?.fields || !row.document.name) continue;
    const docId = row.document.name.split('/').pop() || '';
    const normalized = normalizeNoticeItem(docId, decodeFirestoreFields(row.document.fields));
    if (normalized.is_published === true) {
      items.push(normalized);
    }
  }

  return sortNotices(items);
};

export type PublicNoticesFetchResult =
  | { status: 'ok'; items: NoticeItem[] }
  | { status: 'error'; items: null; reason: string };

/**
 * Fetches published notices for public visitors (pinned first, then newest publishedAt).
 */
export const fetchPublicNoticesDetailed = async (): Promise<PublicNoticesFetchResult> => {
  if (isFirebaseConfigured() && db) {
    try {
      const q = query(
        collection(db, NOTICE_COLLECTION),
        where('is_published', '==', true)
      );
      const snapshot = await getDocs(q);
      const items: NoticeItem[] = [];
      snapshot.forEach((docSnap) => {
        const normalized = normalizeNoticeItem(docSnap.id, docSnap.data());
        if (normalized.is_published === true) {
          items.push(normalized);
        }
      });
      return { status: 'ok', items: sortNotices(items) };
    } catch (error) {
      console.warn('[fetchPublicNotices] Firestore SDK query failed:', error);
      if (firebaseConfig.projectId) {
        try {
          const restItems = await fetchPublicNoticesViaRest(firebaseConfig.projectId);
          return { status: 'ok', items: restItems };
        } catch (restErr) {
          console.warn('[fetchPublicNotices] REST fallback failed:', restErr);
        }
      }
      return {
        status: 'error',
        items: null,
        reason: error instanceof Error ? error.message : '공지사항 조회 실패',
      };
    }
  }

  if (firebaseConfig.projectId) {
    try {
      const restItems = await fetchPublicNoticesViaRest(firebaseConfig.projectId);
      return { status: 'ok', items: restItems };
    } catch (error) {
      return {
        status: 'error',
        items: null,
        reason: error instanceof Error ? error.message : '공지사항 조회 실패',
      };
    }
  }

  return {
    status: 'error',
    items: null,
    reason: 'Firebase 프로젝트 설정(projectId)이 누락되었습니다.',
  };
};

export type PublicNoticeDetailResult =
  | { status: 'ok'; item: NoticeItem }
  | { status: 'denied'; reason: string }
  | { status: 'not_found'; reason: string }
  | { status: 'error'; reason: string };

const fetchPublicNoticeByIdViaRest = async (
  projectId: string,
  noticeId: string
): Promise<PublicNoticeDetailResult> => {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${NOTICE_COLLECTION}/${encodeURIComponent(noticeId)}`;
  const res = await fetch(endpoint, { method: 'GET' });

  if (res.status === 401 || res.status === 403) {
    return {
      status: 'denied',
      reason: '비공개 공지사항이거나 열람 권한이 없습니다. 공개된 공지사항만 확인하실 수 있습니다.',
    };
  }
  if (res.status === 404) {
    return {
      status: 'not_found',
      reason: '요청하신 공지사항을 찾을 수 없습니다.',
    };
  }
  if (!res.ok) {
    return {
      status: 'error',
      reason: `공지사항을 불러오는 중 오류가 발생했습니다. (HTTP ${res.status})`,
    };
  }

  const docJson = (await res.json()) as { fields?: Record<string, any> };
  if (!docJson.fields) {
    return {
      status: 'not_found',
      reason: '요청하신 공지사항을 찾을 수 없습니다.',
    };
  }

  const item = normalizeNoticeItem(noticeId, decodeFirestoreFields(docJson.fields));
  if (item.is_published !== true) {
    return {
      status: 'denied',
      reason: '비공개 공지사항은 방문자 상세 주소에서 열람할 수 없습니다.',
    };
  }

  return { status: 'ok', item };
};

/**
 * Fetches a single published notice for visitor direct URL access (`/notices/:id`).
 * Strictly blocks private notices (`is_published !== true`) both via Firestore Rules and client check.
 */
export const fetchPublicNoticeById = async (
  rawNoticeId: string
): Promise<PublicNoticeDetailResult> => {
  const noticeId = (rawNoticeId || '').trim();
  if (!isValidNoticeId(noticeId)) {
    return {
      status: 'not_found',
      reason: '유효하지 않은 공지사항 주소입니다.',
    };
  }

  if (isFirebaseConfigured() && db) {
    try {
      const snap = await getDoc(doc(db, NOTICE_COLLECTION, noticeId));
      if (!snap.exists()) {
        return {
          status: 'not_found',
          reason: '요청하신 공지사항을 찾을 수 없거나 삭제되었습니다.',
        };
      }
      const item = normalizeNoticeItem(snap.id, snap.data());
      if (item.is_published !== true) {
        return {
          status: 'denied',
          reason: '비공개 공지사항은 방문자 상세 주소에서 열람할 수 없습니다.',
        };
      }
      return { status: 'ok', item };
    } catch (error: any) {
      if (error?.code === 'permission-denied') {
        return {
          status: 'denied',
          reason: '비공개 공지사항이거나 열람 권한이 없습니다. 공개된 공지사항만 확인하실 수 있습니다.',
        };
      }
      if (firebaseConfig.projectId) {
        return fetchPublicNoticeByIdViaRest(firebaseConfig.projectId, noticeId);
      }
      return {
        status: 'error',
        reason: error instanceof Error ? error.message : '공지사항 조회 중 오류가 발생했습니다.',
      };
    }
  }

  if (firebaseConfig.projectId) {
    return fetchPublicNoticeByIdViaRest(firebaseConfig.projectId, noticeId);
  }

  return {
    status: 'error',
    reason: 'Firebase 프로젝트 설정(projectId)이 누락되었습니다.',
  };
};

/**
 * Fetches all notices (published + private) for verified administrators.
 */
export const fetchAdminNotices = async (): Promise<NoticeItem[]> => {
  await assertAdminNoticePermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }

  const snapshot = await getDocs(collection(db, NOTICE_COLLECTION));
  const items: NoticeItem[] = [];
  snapshot.forEach((docSnap) => {
    items.push(normalizeNoticeItem(docSnap.id, docSnap.data()));
  });

  return sortNotices(items);
};

export interface NoticeMutationInput {
  category: string;
  title: string;
  content: string;
  is_published: boolean;
  is_pinned: boolean;
  publishedAt?: string;
}

const validateNoticeInput = (input: NoticeMutationInput): {
  category: string;
  title: string;
  content: string;
} => {
  const category = (input.category || '').trim();
  const title = (input.title || '').trim();
  const content = (input.content || '').trim();

  if (!category) {
    throw new Error('공지 구분을 선택하거나 입력해 주세요.');
  }
  if (category.length > MAX_NOTICE_CATEGORY_LENGTH) {
    throw new Error(`공지 구분은 최대 ${MAX_NOTICE_CATEGORY_LENGTH}자까지 입력할 수 있습니다.`);
  }
  if (!title) {
    throw new Error('공지 제목을 입력해 주세요.');
  }
  if (title.length > MAX_NOTICE_TITLE_LENGTH) {
    throw new Error(`공지 제목은 최대 ${MAX_NOTICE_TITLE_LENGTH}자까지 입력할 수 있습니다.`);
  }
  if (!content) {
    throw new Error('공지 본문 내용을 입력해 주세요.');
  }
  if (content.length > MAX_NOTICE_CONTENT_LENGTH) {
    throw new Error(`공지 본문은 최대 ${MAX_NOTICE_CONTENT_LENGTH}자까지 입력할 수 있습니다.`);
  }

  return { category, title, content };
};

/**
 * Creates a new notice (defaults to private unless explicitly checked).
 */
export const createNotice = async (input: NoticeMutationInput): Promise<NoticeItem> => {
  await assertAdminNoticePermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }

  const { category, title, content } = validateNoticeInput(input);
  const now = new Date().toISOString();
  const docRef = doc(collection(db, NOTICE_COLLECTION));
  const payload = {
    category,
    title,
    content,
    is_published: Boolean(input.is_published),
    is_pinned: Boolean(input.is_pinned),
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(docRef, payload);
  return { id: docRef.id, ...payload };
};

/**
 * Updates an existing notice while keeping createdAt immutable.
 */
export const updateNotice = async (
  id: string,
  input: NoticeMutationInput,
  wasPublished?: boolean
): Promise<Partial<NoticeItem>> => {
  await assertAdminNoticePermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }
  if (!isValidNoticeId(id)) {
    throw new Error('유효하지 않은 공지사항 ID입니다.');
  }

  const { category, title, content } = validateNoticeInput(input);
  const now = new Date().toISOString();
  const nextPublished = Boolean(input.is_published);
  const nextPublishedAt =
    wasPublished === false && nextPublished === true
      ? now
      : input.publishedAt || now;

  const updates = {
    category,
    title,
    content,
    is_published: nextPublished,
    is_pinned: Boolean(input.is_pinned),
    publishedAt: nextPublishedAt,
    updatedAt: now,
  };

  await updateDoc(doc(db, NOTICE_COLLECTION, id), updates);
  return updates;
};

/**
 * Toggles public visibility of a notice (`is_published`).
 */
export const toggleNoticePublish = async (
  id: string,
  currentPublished: boolean
): Promise<{ is_published: boolean; publishedAt?: string; updatedAt: string }> => {
  await assertAdminNoticePermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }
  if (!isValidNoticeId(id)) {
    throw new Error('유효하지 않은 공지사항 ID입니다.');
  }

  const nextPublished = !currentPublished;
  const now = new Date().toISOString();
  const updates: Record<string, any> = {
    is_published: nextPublished,
    updatedAt: now,
  };
  if (nextPublished) {
    updates.publishedAt = now;
  }

  await updateDoc(doc(db, NOTICE_COLLECTION, id), updates);
  return {
    is_published: nextPublished,
    publishedAt: nextPublished ? now : undefined,
    updatedAt: now,
  };
};

/**
 * Toggles pinned status of a notice (`is_pinned`).
 */
export const toggleNoticePin = async (
  id: string,
  currentPinned: boolean
): Promise<{ is_pinned: boolean; updatedAt: string }> => {
  await assertAdminNoticePermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }
  if (!isValidNoticeId(id)) {
    throw new Error('유효하지 않은 공지사항 ID입니다.');
  }

  const nextPinned = !currentPinned;
  const now = new Date().toISOString();
  await updateDoc(doc(db, NOTICE_COLLECTION, id), {
    is_pinned: nextPinned,
    updatedAt: now,
  });

  return { is_pinned: nextPinned, updatedAt: now };
};

/**
 * Deletes a notice permanently (admin only).
 */
export const deleteNotice = async (id: string): Promise<void> => {
  await assertAdminNoticePermission();

  if (!db) {
    throw new Error('Firestore 데이터베이스가 초기화되지 않았습니다.');
  }
  if (!isValidNoticeId(id)) {
    throw new Error('유효하지 않은 공지사항 ID입니다.');
  }

  await deleteDoc(doc(db, NOTICE_COLLECTION, id));
};
