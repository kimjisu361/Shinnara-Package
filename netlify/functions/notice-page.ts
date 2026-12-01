import { APP_SHELL_HTML } from './_generated/appShell';
import { applySeoToHtml, resolveRouteSeoMetadata } from '../../shared/seo';

interface NetlifyEvent {
  httpMethod: string;
  path?: string;
  rawUrl?: string;
  headers: Record<string, string | undefined>;
}

interface NetlifyResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

const extractRequestPath = (event: NetlifyEvent): string => {
  const orig = event.headers?.['x-nf-original-path'] || event.headers?.['X-Nf-Original-Path'];
  if (orig && orig.startsWith('/notices/')) {
    return orig;
  }
  if (event.rawUrl) {
    try {
      const parsed = new URL(event.rawUrl).pathname;
      if (parsed && !parsed.startsWith('/.netlify/functions/')) {
        return parsed;
      }
    } catch {
      // ignore invalid URL
    }
  }
  if (orig) return orig;
  return event.path || '/notices';
};

export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  const pathname = extractRequestPath(event);
  const { statusCode, meta } = await resolveRouteSeoMetadata(pathname);

  const html = APP_SHELL_HTML
    ? applySeoToHtml(APP_SHELL_HTML, meta)
    : `<!doctype html><html lang="ko"><head><meta charset="UTF-8" /><title>${meta.title}</title><link rel="canonical" href="${meta.canonicalUrl}" /></head><body><div id="root"></div></body></html>`;

  return {
    statusCode,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, must-revalidate',
    },
    body: html,
  };
};
