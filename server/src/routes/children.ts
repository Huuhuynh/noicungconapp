import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../auth.js';
import { pool } from '../db.js';
import { sendError } from '../http.js';

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  birth_year: z.number().int().min(2000).max(2100).nullable().optional(),
});

const patchSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    birth_year: z.number().int().min(2000).max(2100).nullable().optional(),
  })
  .refine(body => body.name !== undefined || body.birth_year !== undefined, {
    message: 'Cần ít nhất một trường để cập nhật.',
  });

type ChildRow = {
  id: string;
  name: string;
  birth_year: number | null;
  created_at: Date;
};

export async function childrenRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/children', async request => {
    const { rows } = await pool.query<ChildRow>(
      `SELECT id, name, birth_year, created_at
       FROM children
       WHERE user_id = $1
       ORDER BY created_at`,
      [request.userId],
    );
    return { data: rows };
  });

  app.post('/children', async (request, reply) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Dữ liệu không hợp lệ.',
        parsed.error.flatten(),
      );
    }
    const { rows } = await pool.query<ChildRow>(
      `INSERT INTO children (user_id, name, birth_year)
       VALUES ($1, $2, $3)
       RETURNING id, name, birth_year, created_at`,
      [request.userId, parsed.data.name, parsed.data.birth_year ?? null],
    );
    return reply.code(201).send({ data: rows[0] });
  });

  app.patch('/children/:childId', async (request, reply) => {
    const params = z.object({ childId: z.string().uuid() }).safeParse(request.params);
    const body = patchSchema.safeParse(request.body);
    if (!params.success || !body.success) {
      return sendError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Dữ liệu không hợp lệ.',
        {
          params: params.success ? undefined : params.error.flatten(),
          body: body.success ? undefined : body.error.flatten(),
        },
      );
    }
    const owned = await pool.query(
      'SELECT user_id FROM children WHERE id = $1',
      [params.data.childId],
    );
    const row = owned.rows[0] as { user_id: string } | undefined;
    if (!row) {
      return sendError(reply, 404, 'CHILD_NOT_FOUND', 'Không tìm thấy hồ sơ con.');
    }
    if (row.user_id !== request.userId) {
      return sendError(reply, 403, 'FORBIDDEN', 'Không có quyền với hồ sơ này.');
    }
    const { rows } = await pool.query<ChildRow>(
      `UPDATE children
       SET name = COALESCE($2, name),
           birth_year = CASE WHEN $3 THEN $4 ELSE birth_year END
       WHERE id = $1
       RETURNING id, name, birth_year, created_at`,
      [
        params.data.childId,
        body.data.name ?? null,
        body.data.birth_year !== undefined,
        body.data.birth_year ?? null,
      ],
    );
    return { data: rows[0] };
  });
}
