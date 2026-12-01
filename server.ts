import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import {
  applySeoToHtml,
  buildSitemapXml,
  fetchPublicNoticesForSitemap,
  resolveRouteSeoMetadata,
} from './shared/seo.js';
import {
  verifyAdminToken,
  parseMultipartImageForm,
  detectAllowedImageFormat,
  uploadPortfolioImageToCloudinary,
  getPortfolioCloudinaryMeta,
  fetchCloudinaryAuthenticatedImage,
  updatePortfolioImageVisibility,
  MAX_IMAGE_SIZE_BYTES,
} from './netlify/functions/_shared/adminFirebase.ts';

const PORT = Number(process.env.PORT) || 3000;

async function handleVerifyAdmin(req: Request, res: Response): Promise<void> {
  try {
    const result = await verifyAdminToken(req.headers.authorization);
    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        isAdmin: false,
        message: result.message,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      isAdmin: true,
      email: result.email,
      emailVerified: true,
      uid: result.uid,
      message: '서버 측 관리자 권한 및 토큰 검증이 성공적으로 완료되었습니다.',
    });
  } catch (error) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    res.status(500).json({
      ok: false,
      isAdmin: false,
      message: `서버 내부 오류: ${errMessage}`,
    });
  }
}

async function handleUploadPortfolioImage(req: Request, res: Response): Promise<void> {
  try {
    // 1. Verify administrator permission on the upload request itself
    const authResult = await verifyAdminToken(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({
        ok: false,
        message: authResult.message,
      });
      return;
    }

    // 2. Validate raw multipart buffer & size
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (rawBody.length === 0) {
      res.status(400).json({
        ok: false,
        message: '업로드할 파일 데이터가 비어 있습니다.',
      });
      return;
    }

    if (rawBody.length > MAX_IMAGE_SIZE_BYTES + 512 * 1024) {
      res.status(413).json({
        ok: false,
        message: '사진 파일 용량은 최대 5MB까지 업로드할 수 있습니다.',
      });
      return;
    }

    const contentType = req.headers['content-type'] || '';
    const parsed = await parseMultipartImageForm(rawBody, contentType);
    if (!parsed.ok) {
      res.status(parsed.status).json({
        ok: false,
        message: parsed.message,
      });
      return;
    }

    // 3. Validate image format (JPG, PNG, WebP) via MIME & magic bytes
    const formatCheck = detectAllowedImageFormat(parsed.fileBuffer, parsed.declaredMime);
    if (!formatCheck.valid) {
      res.status(400).json({
        ok: false,
        message: formatCheck.message,
      });
      return;
    }

    // 4. Upload to Cloudinary (authenticated delivery type)
    const uploadResult = await uploadPortfolioImageToCloudinary({
      portfolioId: parsed.portfolioId,
      buffer: parsed.fileBuffer,
      ext: formatCheck.ext,
    });

    if (!uploadResult.ok) {
      res.status(uploadResult.status).json({
        ok: false,
        message: uploadResult.message,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      imageUrl: uploadResult.imageUrl,
      cloudinaryPublicId: uploadResult.cloudinaryPublicId,
      cloudinaryFormat: uploadResult.cloudinaryFormat,
      cloudinaryVersion: uploadResult.cloudinaryVersion,
      mimeType: formatCheck.mimeType,
      size: parsed.fileBuffer.length,
    });
  } catch (error) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    res.status(500).json({
      ok: false,
      message: `이미지 업로드 처리 중 오류가 발생했습니다: ${errMessage}`,
    });
  }
}

async function handleGetPortfolioImage(req: Request, res: Response): Promise<void> {
  try {
    const portfolioId = typeof req.query.portfolioId === 'string' ? req.query.portfolioId : '';
    const authHeader = req.headers.authorization;

    let adminIdToken: string | undefined;
    if (authHeader) {
      const authResult = await verifyAdminToken(authHeader);
      if (!authResult.ok) {
        res.status(authResult.status).json({
          ok: false,
          message: authResult.message,
        });
        return;
      }
      adminIdToken = authResult.idToken;
    }

    const meta = await getPortfolioCloudinaryMeta({
      portfolioId,
      adminIdToken,
    });
    if (!meta.ok) {
      res.status(meta.status).json({
        ok: false,
        message: meta.message,
      });
      return;
    }

    const fetched = await fetchCloudinaryAuthenticatedImage({
      publicId: meta.publicId,
      format: meta.format,
    });
    if (!fetched.ok) {
      res.status(fetched.status).json({
        ok: false,
        message: fetched.message,
      });
      return;
    }

    res.setHeader('Content-Type', fetched.contentType);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(fetched.buffer);
  } catch (error) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    res.status(500).json({
      ok: false,
      message: `이미지를 불러오는 중 오류가 발생했습니다: ${errMessage}`,
    });
  }
}

async function handleImageVisibilitySync(req: Request, res: Response): Promise<void> {
  try {
    const authResult = await verifyAdminToken(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({
        ok: false,
        message: authResult.message,
      });
      return;
    }

    const body = (req.body || {}) as {
      imagePath?: string;
      isPublished?: boolean;
    };

    const result = await updatePortfolioImageVisibility({
      idToken: authResult.idToken,
      imagePath: typeof body.imagePath === 'string' ? body.imagePath : '',
      isPublished: Boolean(body.isPublished),
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        message: result.message,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      imageUrl: result.imageUrl,
    });
  } catch (error) {
    const errMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    res.status(500).json({
      ok: false,
      message: `사진 공개 상태 동기화 중 오류가 발생했습니다: ${errMessage}`,
    });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  // Disable caching on all /api/* routes (ensures private/public visibility switches take effect immediately)
  app.use('/api', (_req: Request, res: Response, next: express.NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // Explicitly declare JSON Content-Type for all /api/admin/* endpoints
  app.use('/api/admin', (_req: Request, res: Response, next: express.NextFunction) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    next();
  });

  // Admin verification route
  app.post('/api/admin/verify', express.json(), handleVerifyAdmin);
  app.all('/api/admin/verify', (_req: Request, res: Response) => {
    res.status(405).json({
      ok: false,
      isAdmin: false,
      message: 'Method Not Allowed',
    });
  });

  // Admin portfolio image upload route (multipart/form-data, up to ~6MB payload for 5MB image)
  app.post(
    '/api/admin/upload',
    express.raw({
      type: (req) => String(req.headers['content-type'] || '').toLowerCase().includes('multipart/form-data'),
      limit: MAX_IMAGE_SIZE_BYTES + 1024 * 1024,
    }),
    handleUploadPortfolioImage
  );
  app.all('/api/admin/upload', (_req: Request, res: Response) => {
    res.status(405).json({
      ok: false,
      message: 'Method Not Allowed',
    });
  });

  // Legacy Firebase Storage visibility sync route (for pre-existing Storage items)
  app.post('/api/admin/portfolio/image-visibility', express.json(), handleImageVisibilitySync);
  app.all('/api/admin/portfolio/image-visibility', (_req: Request, res: Response) => {
    res.status(405).json({
      ok: false,
      message: 'Method Not Allowed',
    });
  });

  // Visibility-checked portfolio image serving endpoint (Cloudinary authenticated proxy)
  app.get('/api/portfolio/image', handleGetPortfolioImage);
  app.all('/api/portfolio/image', (_req: Request, res: Response) => {
    res.status(405).json({
      ok: false,
      message: 'Method Not Allowed',
    });
  });

  // Catch unknown /api/* routes with JSON 404 before SPA fallback
  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      message: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // JSON error handler for /api/* routes (prevents Express default HTML error responses)
  app.use('/api', (err: { type?: string; status?: number; message?: string }, _req: Request, res: Response, _next: express.NextFunction) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      res.status(413).json({
        ok: false,
        message: '사진 파일 용량은 최대 5MB까지 업로드할 수 있습니다.',
      });
      return;
    }

    const statusCode = typeof err?.status === 'number' && err.status >= 400 ? err.status : 500;
    res.status(statusCode).json({
      ok: false,
      message: err?.message || 'API 요청 처리 중 서버 오류가 발생했습니다.',
    });
  });

  // Dynamic public sitemap.xml (excludes /admin and unpublished notices)
  app.get('/sitemap.xml', async (_req: Request, res: Response) => {
    try {
      const notices = await fetchPublicNoticesForSitemap();
      const xml = buildSitemapXml(notices);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
      res.setHeader('X-Robots-Tag', 'noindex');
      res.status(200).send(xml);
    } catch {
      const xml = buildSitemapXml([]);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.status(200).send(xml);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    const rootIndexPath = path.resolve(import.meta.dirname, 'index.html');

    app.use(vite.middlewares);

    app.get('*', async (req: Request, res: Response, next: express.NextFunction) => {
      try {
        const reqPath = req.path || '/';
        if (
          reqPath.startsWith('/api/') ||
          reqPath.startsWith('/@') ||
          reqPath.startsWith('/src/') ||
          reqPath.startsWith('/node_modules/') ||
          Boolean(path.extname(reqPath))
        ) {
          return next();
        }
        const url = req.originalUrl || '/';
        const rawTemplate = fs.readFileSync(rootIndexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(url, rawTemplate);
        const { statusCode, meta } = await resolveRouteSeoMetadata(reqPath);
        const finalHtml = applySeoToHtml(transformed, meta);
        res.status(statusCode).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(finalHtml);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(import.meta.dirname, 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath, { index: false }));
    app.get('*', async (req: Request, res: Response) => {
      try {
        const baseHtml = fs.readFileSync(distIndexPath, 'utf8');
        const { statusCode, meta } = await resolveRouteSeoMetadata(req.path);
        const finalHtml = applySeoToHtml(baseHtml, meta);
        res.status(statusCode).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(finalHtml);
      } catch {
        res.sendFile(distIndexPath);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
