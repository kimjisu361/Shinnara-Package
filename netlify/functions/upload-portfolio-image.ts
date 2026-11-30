import {
  verifyAdminToken,
  parseMultipartImageForm,
  detectAllowedImageFormat,
  uploadPortfolioImageToCloudinary,
  MAX_IMAGE_SIZE_BYTES,
} from './_shared/adminFirebase';

interface NetlifyEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body: string | null;
  isBase64Encoded?: boolean;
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
    // 1. Verify administrator permission on the upload request itself
    const authHeader = event.headers['authorization'] || event.headers['Authorization'];
    const authResult = await verifyAdminToken(authHeader);
    if (!authResult.ok) {
      return {
        statusCode: authResult.status,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: authResult.message }),
      };
    }

    // 2. Decode request body & parse multipart form-data
    if (!event.body) {
      return {
        statusCode: 400,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: '업로드할 파일 데이터가 비어 있습니다.' }),
      };
    }

    const rawBody = Buffer.from(event.body, event.isBase64Encoded ? 'base64' : 'utf8');
    if (rawBody.length > MAX_IMAGE_SIZE_BYTES + 512 * 1024) {
      return {
        statusCode: 413,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: '사진 파일 용량은 최대 5MB까지 업로드할 수 있습니다.' }),
      };
    }

    const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';
    const parsed = await parseMultipartImageForm(rawBody, contentType);
    if (!parsed.ok) {
      return {
        statusCode: parsed.status,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: parsed.message }),
      };
    }

    // 3. Validate image format (JPG, PNG, WebP) via MIME & magic bytes
    const formatCheck = detectAllowedImageFormat(parsed.fileBuffer, parsed.declaredMime);
    if (!formatCheck.valid) {
      return {
        statusCode: 400,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: formatCheck.message }),
      };
    }

    // 4. Upload to Cloudinary (authenticated delivery type)
    const uploadResult = await uploadPortfolioImageToCloudinary({
      portfolioId: parsed.portfolioId,
      buffer: parsed.fileBuffer,
      ext: formatCheck.ext,
    });

    if (!uploadResult.ok) {
      return {
        statusCode: uploadResult.status,
        headers: defaultHeaders,
        body: JSON.stringify({ ok: false, message: uploadResult.message }),
      };
    }

    return {
      statusCode: 200,
      headers: defaultHeaders,
      body: JSON.stringify({
        ok: true,
        imageUrl: uploadResult.imageUrl,
        cloudinaryPublicId: uploadResult.cloudinaryPublicId,
        cloudinaryFormat: uploadResult.cloudinaryFormat,
        cloudinaryVersion: uploadResult.cloudinaryVersion,
        mimeType: formatCheck.mimeType,
        size: parsed.fileBuffer.length,
      }),
    };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    return {
      statusCode: 500,
      headers: defaultHeaders,
      body: JSON.stringify({
        ok: false,
        message: `이미지 업로드 처리 중 오류가 발생했습니다: ${errMessage}`,
      }),
    };
  }
};
