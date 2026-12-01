export interface StaticSeoRoute {
  key: 'home' | 'services' | 'archive' | 'process' | 'notices' | 'location' | 'quote';
  path: string;
  title: string;
  description: string;
  changefreq: string;
  priority: string;
}

export interface SeoMetaPayload {
  title: string;
  description: string;
  canonicalUrl: string;
  ogTitle?: string;
  ogDescription?: string;
  ogUrl?: string;
  noindex?: boolean;
}

export interface PublicSitemapNotice {
  id: string;
  lastmod: string;
}

export declare const SITE_ORIGIN: string;
export declare const OG_IMAGE_URL: string;
export declare const STATIC_PUBLIC_ROUTES: StaticSeoRoute[];
export declare const ADMIN_ROUTE_SEO: {
  key: 'admin';
  path: string;
  title: string;
  description: string;
  noindex: boolean;
};

export declare function normalizePublicPath(rawPath: string): string;
export declare function getCanonicalUrl(pathname: string): string;
export declare function buildNoticeExcerpt(content: string, maxLen?: number): string;
export declare function applySeoToHtml(html: string, meta: SeoMetaPayload): string;
export declare function fetchPublicNoticeByIdForSeo(noticeId: string): Promise<
  | {
      status: 'ok';
      notice: {
        id: string;
        title: string;
        description: string;
        publishedAt: string;
        updatedAt: string;
      };
    }
  | { status: 'denied' | 'not_found' | 'error' }
>;
export declare function fetchPublicNoticesForSitemap(): Promise<PublicSitemapNotice[]>;
export declare function buildSitemapXml(publishedNotices?: PublicSitemapNotice[]): string;
export declare function resolveRouteSeoMetadata(rawPathname: string): Promise<{
  statusCode: number;
  meta: SeoMetaPayload;
}>;
