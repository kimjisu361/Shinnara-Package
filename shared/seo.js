export const SITE_ORIGIN = 'https://shinnarapackage.netlify.app';
export const OG_IMAGE_URL = `${SITE_ORIGIN}/assets/kkome-photocard-og.png`;
const FIREBASE_PROJECT_ID = 'shinnara-package';

export const STATIC_PUBLIC_ROUTES = [
  {
    key: 'home',
    path: '/',
    title: '신나라패키지 | 굿즈·포토카드 포장 및 세트 구성',
    description:
      '소량 개별 포장은 100개부터 상담 가능합니다. 포토카드 개별 포장, 예약판매 특전, 행사 굿즈 세트 구성 및 정기 포장을 상담해 드립니다.',
    changefreq: 'weekly',
    priority: '1.0',
  },
  {
    key: 'services',
    path: '/services',
    title: '포장 서비스 | 신나라패키지',
    description:
      '포토카드 OPP 개별 포장, 예약판매 특전, 굿즈 세트 구성, 분류 포장 및 정기 포장 서비스 사양과 자재 안내를 확인하세요.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  {
    key: 'archive',
    path: '/archive',
    title: '작업 사례 | 신나라패키지',
    description:
      '신나라패키지가 실제 진행한 포토카드, 스티커, 액세서리, 공연 굿즈 세트 등 다양한 포장 작업 사례와 포장 방식을 확인하세요.',
    changefreq: 'weekly',
    priority: '0.9',
  },
  {
    key: 'process',
    path: '/process',
    title: '진행 안내 | 신나라패키지',
    description:
      '견적 문의부터 사양·일정 확정, 굿즈 입고 및 검수, 포장 작업, 퀵서비스 납품까지 신나라패키지 포장 진행 절차를 안내합니다.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  {
    key: 'notices',
    path: '/notices',
    title: '공지사항 | 신나라패키지',
    description:
      '신나라패키지의 굿즈 입고·퀵서비스 납품 안내, 포장 사양 및 납품 일정 변경, 정기 포장 상담 등 주요 공지사항을 확인하세요.',
    changefreq: 'weekly',
    priority: '0.8',
  },
  {
    key: 'location',
    path: '/location',
    title: '찾아오는 길 | 신나라패키지',
    description:
      '인천광역시 부평구 주부토로 236 인천테크노밸리 U1 센터 D동 615호 신나라패키지 작업실 위치, 교통편, 화물 하역 및 방문 예약 안내.',
    changefreq: 'monthly',
    priority: '0.7',
  },
  {
    key: 'quote',
    path: '/quote',
    title: '견적 문의 | 신나라패키지',
    description:
      '소량 개별 포장 100개부터 정기·반복 굿즈 포장까지. 굿즈 종류, 예상 수량, 포장 방식을 남겨주시면 작업 범위와 일정을 상담해 드립니다.',
    changefreq: 'monthly',
    priority: '0.9',
  },
];

export const ADMIN_ROUTE_SEO = {
  key: 'admin',
  path: '/admin',
  title: '관리자 | 신나라패키지',
  description: '신나라패키지 관리자 전용 페이지입니다.',
  noindex: true,
};

export const escapeHtmlAttr = (val) =>
  String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const escapeXml = (val) =>
  String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const normalizePublicPath = (rawPath) => {
  const pathOnly = String(rawPath || '/').split('?')[0].split('#')[0] || '/';
  if (pathOnly === '/' || pathOnly === '') return '/';
  return pathOnly.replace(/\/+$/, '') || '/';
};

export const getCanonicalUrl = (pathname) => {
  const normalized = normalizePublicPath(pathname);
  return normalized === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${normalized}`;
};

export const buildNoticeExcerpt = (content, maxLen = 140) => {
  const collapsed = String(content || '').replace(/\s+/g, ' ').trim();
  if (!collapsed) {
    return '신나라패키지 공지사항 안내입니다.';
  }
  if (collapsed.length <= maxLen) return collapsed;
  return `${collapsed.slice(0, maxLen - 1).trim()}…`;
};

export const applySeoToHtml = (html, meta) => {
  const titleText = escapeHtmlAttr(meta.title);
  const descAttr = escapeHtmlAttr(meta.description);
  const canonicalAttr = escapeHtmlAttr(meta.canonicalUrl);
  const ogTitleAttr = escapeHtmlAttr(meta.ogTitle || meta.title);
  const ogDescAttr = escapeHtmlAttr(meta.ogDescription || meta.description);
  const ogUrlAttr = escapeHtmlAttr(meta.ogUrl || meta.canonicalUrl);

  let out = String(html);

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${titleText}</title>`);

  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta\n      name="description"\n      content="${descAttr}"\n    />`
  );

  out = out.replace(
    /<link\s+rel="canonical"[^>]*\/?>/i,
    `<link rel="canonical" href="${canonicalAttr}" />`
  );

  // Remove any previously injected robots tag so repeated transforms stay clean
  out = out.replace(/\s*<meta\s+name="robots"[^>]*\/?>/gi, '');
  if (meta.noindex) {
    out = out.replace(
      /<link\s+rel="canonical"[^>]*\/?>/i,
      (match) => `${match}\n    <meta name="robots" content="noindex, nofollow" />`
    );
  }

  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${ogUrlAttr}" />`
  );

  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${ogTitleAttr}" />`
  );

  out = out.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta\n      property="og:description"\n      content="${ogDescAttr}"\n    />`
  );

  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${ogTitleAttr}" />`
  );

  out = out.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta\n      name="twitter:description"\n      content="${ogDescAttr}"\n    />`
  );

  return out;
};

const decodeFirestoreField = (field) => {
  if (!field || typeof field !== 'object') return undefined;
  if ('stringValue' in field) return field.stringValue;
  if ('booleanValue' in field) return Boolean(field.booleanValue);
  if ('integerValue' in field) return Number(field.integerValue);
  if ('doubleValue' in field) return Number(field.doubleValue);
  if ('timestampValue' in field) return field.timestampValue;
  return undefined;
};

export const fetchPublicNoticeByIdForSeo = async (noticeId) => {
  const cleanId = String(noticeId || '').trim();
  if (!cleanId) return { status: 'not_found' };

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/(default)/documents/notices/${encodeURIComponent(cleanId)}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(4000),
    });

    if (res.status === 404) {
      return { status: 'not_found' };
    }
    if (res.status === 401 || res.status === 403) {
      return { status: 'denied' };
    }
    if (!res.ok) {
      return { status: 'error' };
    }

    const doc = await res.json();
    const fields = doc?.fields;
    if (!fields) return { status: 'not_found' };

    const isPublished = decodeFirestoreField(fields.is_published) === true;
    if (!isPublished) {
      return { status: 'denied' };
    }

    const title = String(decodeFirestoreField(fields.title) || '공지사항').trim();
    const content = String(decodeFirestoreField(fields.content) || '').trim();
    const publishedAt = String(decodeFirestoreField(fields.publishedAt) || '');
    const updatedAt = String(decodeFirestoreField(fields.updatedAt) || publishedAt);

    return {
      status: 'ok',
      notice: {
        id: cleanId,
        title,
        description: buildNoticeExcerpt(content),
        publishedAt,
        updatedAt,
      },
    };
  } catch {
    return { status: 'error' };
  }
};

export const fetchPublicNoticesForSitemap = async () => {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/(default)/documents:runQuery`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'notices' }],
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

    if (!res.ok) return [];

    const rows = await res.json();
    const items = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      const fields = row?.document?.fields;
      const name = row?.document?.name;
      if (!fields || !name) continue;
      if (decodeFirestoreField(fields.is_published) !== true) continue;
      const id = String(name.split('/').pop() || '').trim();
      if (!id) continue;
      const updatedAt =
        decodeFirestoreField(fields.updatedAt) ||
        decodeFirestoreField(fields.publishedAt) ||
        decodeFirestoreField(fields.createdAt) ||
        '';
      items.push({ id, lastmod: String(updatedAt || '') });
    }

    items.sort((a, b) => b.lastmod.localeCompare(a.lastmod));
    return items;
  } catch {
    return [];
  }
};

const formatLastmodDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export const buildSitemapXml = (publishedNotices = []) => {
  const urls = STATIC_PUBLIC_ROUTES.map((route) => ({
    loc: getCanonicalUrl(route.path),
    changefreq: route.changefreq,
    priority: route.priority,
    lastmod: '',
  }));

  for (const notice of publishedNotices) {
    if (!notice?.id) continue;
    urls.push({
      loc: `${SITE_ORIGIN}/notices/${encodeURIComponent(notice.id)}`,
      changefreq: 'monthly',
      priority: '0.6',
      lastmod: formatLastmodDate(notice.lastmod),
    });
  }

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((entry) => {
      const parts = [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
      ];
      if (entry.lastmod) {
        parts.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      }
      if (entry.changefreq) {
        parts.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
      }
      if (entry.priority) {
        parts.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
      }
      parts.push('  </url>');
      return parts.join('\n');
    }),
    '</urlset>',
  ];

  return `${lines.join('\n')}\n`;
};

export const resolveRouteSeoMetadata = async (rawPathname) => {
  const normalized = normalizePublicPath(rawPathname);
  const lower = normalized.toLowerCase();

  if (lower === '/admin') {
    return {
      statusCode: 200,
      meta: {
        title: ADMIN_ROUTE_SEO.title,
        description: ADMIN_ROUTE_SEO.description,
        canonicalUrl: getCanonicalUrl('/admin'),
        noindex: true,
      },
    };
  }

  const staticMatch = STATIC_PUBLIC_ROUTES.find((r) => r.path === lower);
  if (staticMatch) {
    return {
      statusCode: 200,
      meta: {
        title: staticMatch.title,
        description: staticMatch.description,
        canonicalUrl: getCanonicalUrl(staticMatch.path),
        noindex: false,
      },
    };
  }

  if (lower.startsWith('/notices/')) {
    const rawSlug = normalized.slice('/notices/'.length).split('/')[0] || '';
    let noticeId = rawSlug;
    try {
      noticeId = decodeURIComponent(rawSlug);
    } catch {
      noticeId = rawSlug;
    }

    if (noticeId) {
      const noticeResult = await fetchPublicNoticeByIdForSeo(noticeId);
      if (noticeResult.status === 'ok' && noticeResult.notice) {
        const canonicalNoticeUrl = `${SITE_ORIGIN}/notices/${encodeURIComponent(noticeId)}`;
        return {
          statusCode: 200,
          meta: {
            title: `${noticeResult.notice.title} | 신나라패키지 공지사항`,
            description: noticeResult.notice.description,
            canonicalUrl: canonicalNoticeUrl,
            noindex: false,
          },
        };
      }

      if (noticeResult.status === 'denied' || noticeResult.status === 'not_found') {
        const noticesRoute = STATIC_PUBLIC_ROUTES.find((r) => r.key === 'notices');
        return {
          statusCode: 404,
          meta: {
            title: noticesRoute.title,
            description: noticesRoute.description,
            canonicalUrl: getCanonicalUrl('/notices'),
            noindex: true,
          },
        };
      }

      // Fallback if Firestore lookup temporarily errored
      const noticesRoute = STATIC_PUBLIC_ROUTES.find((r) => r.key === 'notices');
      return {
        statusCode: 200,
        meta: {
          title: noticesRoute.title,
          description: noticesRoute.description,
          canonicalUrl: `${SITE_ORIGIN}/notices/${encodeURIComponent(noticeId)}`,
          noindex: false,
        },
      };
    }
  }

  // Fallback for unknown SPA path
  const homeRoute = STATIC_PUBLIC_ROUTES[0];
  return {
    statusCode: 200,
    meta: {
      title: homeRoute.title,
      description: homeRoute.description,
      canonicalUrl: getCanonicalUrl('/'),
      noindex: true,
    },
  };
};
