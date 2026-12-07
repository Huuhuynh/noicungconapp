import type { FastifyReply, FastifyRequest } from 'fastify';
import { sendError } from './http.js';
import { verifyAccessToken } from './tokens.js';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string;
  }
}

export async function requireUser(request: FastifyRequest, reply: FastifyReply) {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return sendError(reply, 401, 'UNAUTHORIZED', 'Cần đăng nhập.');
  }
  try {
    request.userId = await verifyAccessToken(header.slice('Bearer '.length));
  } catch {
    return sendError(reply, 401, 'UNAUTHORIZED', 'Phiên đăng nhập không hợp lệ.');
  }
}
