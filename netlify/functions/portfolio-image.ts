import {
  verifyAdminToken,
  getPortfolioCloudinaryMeta,
  fetchCloudinaryAuthenticatedImage,
  buildShortLivedCloudinaryDownloadUrl,
} from './_shared/adminFirebase';

interface NetlifyEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  queryStringParameters?: Record<string, string | undefined>;
}

interface NetlifyResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
  isBase64Encoded?: boolean;
}

const LAMBDA_SAFE_BINARY_LIMIT = 4 * 1024 * 1024; // 4MB raw (~5.3MB base64, safely under 6MB Lambda limit)

export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  const jsonHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    Pragma: 'no-cache',
  };

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: jsonHeaders,
      body: JSON.stringify({ ok: false, message: 'Method Not Allowed' }),
    };
  }

  try {
    const portfolioId = event.queryStringParameters?.portfolioId || '';
    const authHeader = event.headers['authorization'] || event.headers['Authorization'];

    let adminIdToken: string | undefined;
    if (authHeader) {
      const authResult = await verifyAdminToken(authHeader);
      if (!authResult.ok) {
        return {
          statusCode: authResult.status,
          headers: jsonHeaders,
          body: JSON.stringify({ ok: false, message: authResult.message }),
        };
      }
      adminIdToken = authResult.idToken;
    }

    const meta = await getPortfolioCloudinaryMeta({
      portfolioId,
      adminIdToken,
    });

    if (!meta.ok) {
      return {
        statusCode: meta.status,
        headers: jsonHeaders,
        body: JSON.stringify({ ok: false, message: meta.message }),
      };
    }

    const fetched = await fetchCloudinaryAuthenticatedImage({
      publicId: meta.publicId,
      format: meta.format,
    });

    if (!fetched.ok) {
      return {
        statusCode: fetched.status,
        headers: jsonHeaders,
        body: JSON.stringify({ ok: false, message: fetched.message }),
      };
    }

    if (fetched.buffer.length <= LAMBDA_SAFE_BINARY_LIMIT) {
      return {
        statusCode: 200,
        isBase64Encoded: true,
        headers: {
          'Content-Type': fetched.contentType,
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          Pragma: 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        },
        body: fetched.buffer.toString('base64'),
      };
    }

    // Fallback for 4MB~5MB images exceeding Lambda 6MB base64 response limit: short-lived 30s signed URL redirect
    const shortRedirect = buildShortLivedCloudinaryDownloadUrl({
      publicId: meta.publicId,
      format: meta.format,
      expiresInSeconds: 30,
    });
    if (!shortRedirect.ok) {
      return {
        statusCode: shortRedirect.status,
        headers: jsonHeaders,
        body: JSON.stringify({ ok: false, message: shortRedirect.message }),
      };
    }

    return {
      statusCode: 302,
      headers: {
        Location: shortRedirect.url,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
      },
      body: '',
    };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    return {
      statusCode: 500,
      headers: jsonHeaders,
      body: JSON.stringify({
        ok: false,
        message: `이미지를 불러오는 중 오류가 발생했습니다: ${errMessage}`,
      }),
    };
  }
};
