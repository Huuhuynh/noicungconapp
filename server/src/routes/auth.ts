import { hash, verify } from '@node-rs/argon2';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { pool } from '../db.js';
import { sendError } from '../http.js';
import {
  issueTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  type PublicUser,
} from '../tokens.js';

const registerSchema = z
  .object({
    email: z.string().email().optional(),
    phone: z.string().trim().min(8).max(20).optional(),
    password: z.string().min(8).max(72),
    display_name: z.string().trim().min(1).max(80),
  })
  .refine(body => body.email || body.phone, {
    message: 'Cần email hoặc số điện thoại.',
  });

const loginSchema = z
  .object({
    email: z.string().email().optional(),
    phone: z.string().trim().min(8).max(20).optional(),
    password: z.string().min(1).max(72),
  })
  .refine(body => body.email || body.phone, {
    message: 'Cần email hoặc số điện thoại.',
  });

const refreshSchema = z.object({
  refresh_token: z.string().min(20),
});

function normalizeEmail(email?: string) {
  return email?.trim().toLowerCase();
}

export async function authRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Dữ liệu không hợp lệ.',
        parsed.error.flatten(),
      );
    }
    const email = normalizeEmail(parsed.data.email) ?? null;
    const phone = parsed.data.phone ?? null;
    const passwordHash = await hash(parsed.data.password);
    try {
      const { rows } = await pool.query<PublicUser>(
        `INSERT INTO users (email, phone, password_hash, display_name)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, phone, display_name`,
        [email, phone, passwordHash, parsed.data.display_name],
      );
      const session = await issueTokens(rows[0]);
      return reply.code(201).send({ data: session });
    } catch (error) {
      if (isUniqueViolation(error)) {
        return sendError(
          reply,
          409,
          'ACCOUNT_EXISTS',
          'Email hoặc số điện thoại đã được dùng.',
        );
      }
      throw error;
    }
  });

  app.post('/auth/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Dữ liệu không hợp lệ.',
        parsed.error.flatten(),
      );
    }
    const email = normalizeEmail(parsed.data.email) ?? null;
    const phone = parsed.data.phone ?? null;
    const { rows } = await pool.query<PublicUser & { password_hash: string }>(
      `SELECT id, email, phone, display_name, password_hash
       FROM users
       WHERE ($1::text IS NOT NULL AND email = $1)
          OR ($2::text IS NOT NULL AND phone = $2)
       LIMIT 1`,
      [email, phone],
    );
    const user = rows[0];
    const passwordOk = user
      ? await verify(user.password_hash, parsed.data.password)
      : false;
    if (!user || !passwordOk) {
      return sendError(
        reply,
        401,
        'INVALID_CREDENTIALS',
        'Email, số điện thoại hoặc mật khẩu không đúng.',
      );
    }
    const session = await issueTokens({
      id: user.id,
      email: user.email,
      phone: user.phone,
      display_name: user.display_name,
    });
    return { data: session };
  });

  app.post('/auth/refresh', async (request, reply) => {
    const parsed = refreshSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Dữ liệu không hợp lệ.',
        parsed.error.flatten(),
      );
    }
    const session = await rotateRefreshToken(parsed.data.refresh_token);
    if (!session) {
      return sendError(
        reply,
        401,
        'UNAUTHORIZED',
        'Refresh token không hợp lệ.',
      );
    }
    return { data: session };
  });

  app.post('/auth/logout', async (request, reply) => {
    const parsed = refreshSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Dữ liệu không hợp lệ.',
        parsed.error.flatten(),
      );
    }
    await revokeRefreshToken(parsed.data.refresh_token);
    return reply.code(204).send();
  });
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  );
}
