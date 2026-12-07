import Fastify from 'fastify';
import { sendError } from './http.js';
import { authRoutes } from './routes/auth.js';
import { childrenRoutes } from './routes/children.js';
import { contentRoutes } from './routes/content.js';
import { progressRoutes } from './routes/progress.js';

export function buildApp() {
  const app = Fastify({ logger: true });

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    return sendError(reply, 500, 'INTERNAL', 'Có lỗi trên máy chủ.');
  });

  app.get('/health', async () => ({ data: { ok: true } }));
  app.register(authRoutes, { prefix: '/v1' });
  app.register(contentRoutes, { prefix: '/v1' });
  app.register(childrenRoutes, { prefix: '/v1' });
  app.register(progressRoutes, { prefix: '/v1' });

  return app;
}
