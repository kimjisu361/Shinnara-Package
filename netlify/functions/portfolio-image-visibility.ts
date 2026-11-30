import {
  verifyAdminToken,
  updatePortfolioImageVisibility,
} from './_shared/adminFirebase';

interface NetlifyEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body: string | null;
}

interface NetlifyResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  const defaultHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: defaultHeaders,
      body: JSON.stringify({ ok: false, message: 'Method Not Allowed' }),
    };
  }

  try {
    const authHeader = event.headers['authorization'] || event.headers['Authorization'];
    const authResult = await verifyAdminToken(authHeader);
    if (!authResult.ok) {
      return {
        statusCode: authResult.status,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: authResult.message }),
      };
    }

    const body = JSON.parse(event.body || '{}') as {
      imagePath?: string;
      isPublished?: boolean;
    };

    const result = await updatePortfolioImageVisibility({
      idToken: authResult.idToken,
      imagePath: body.imagePath || '',
      isPublished: Boolean(body.isPublished),
    });

    if (!result.ok) {
      return {
        statusCode: result.status,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: result.message }),
      };
    }

    return {
      statusCode: 200,
      headers: defaultHeaders,
      body: JSON.stringify({
        ok: true,
        imageUrl: result.imageUrl,
      }),
    };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    return {
      statusCode: 500,
      headers: defaultHeaders,
      body: JSON.stringify({
        ok: false,
        message: `사진 공개 상태 동기화 중 오류가 발생했습니다: ${errMessage}`,
      }),
    };
  }
};
