import { fetchPublicNoticesForSitemap, buildSitemapXml } from '../../shared/seo';

interface NetlifyResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

export const handler = async (): Promise<NetlifyResponse> => {
  const notices = await fetchPublicNoticesForSitemap();
  const xml = buildSitemapXml(notices);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, must-revalidate',
      'X-Robots-Tag': 'noindex',
    },
    body: xml,
  };
};
