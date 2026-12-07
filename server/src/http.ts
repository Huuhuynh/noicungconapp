import type { FastifyReply } from 'fastify';

export function sendError(
  reply: FastifyReply,
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return reply.code(status).send({
    error: {
      code,
      message,
      ...(details === undefined ? {} : { details }),
    },
  });
}
