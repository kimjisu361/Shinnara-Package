import { verifyAdminToken } from './_shared/adminFirebase';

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

/**
 * Netlify Serverless Function: verify-admin
 * Validates Firebase ID Token against Google Identity Toolkit REST API
 * and confirms that the user matches ADMIN_ALLOWED_EMAIL with email_verified === true.
 */
export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: defaultHeaders,
      body: JSON.stringify({ ok: false, isAdmin: false, message: 'Method Not Allowed' }),
    };
  }

  try {
    const authHeader = event.headers['authorization'] || event.headers['Authorization'];
    const result = await verifyAdminToken(authHeader);

    if (!result.ok) {
      return {
        statusCode: result.status,
        headers: defaultHeaders,
        body: JSON.stringify({
          ok: false,
          isAdmin: false,
          message: result.message,
        }),
      };
    }

    return {
      statusCode: 200,
      headers: defaultHeaders,
      body: JSON.stringify({
        ok: true,
        isAdmin: true,
        email: result.email,
        emailVerified: true,
        uid: result.uid,
        message: '서버 측 관리자 권한 및 토큰 검증이 성공적으로 완료되었습니다.',
      }),
    };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    return {
      statusCode: 500,
      headers: defaultHeaders,
      body: JSON.stringify({
        ok: false,
        isAdmin: false,
        message: `서버 내부 오류: ${errMessage}`,
      }),
    };
  }
};
