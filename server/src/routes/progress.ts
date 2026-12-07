import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../auth.js';
import { pool } from '../db.js';
import { sendError } from '../http.js';

const paramsSchema = z.object({
  childId: z.string().uuid(),
  slug: z.string().trim().min(1).max(80).optional(),
});

const putSchema = z.object({
  status: z.enum(['in_progress', 'completed']),
  current_step_id: z.string().uuid().nullable(),
  completed_step_ids: z.array(z.string().uuid()),
  client_updated_at: z.string().datetime(),
});

type ProgressRow = {
  slug: string;
  status: 'in_progress' | 'completed';
  current_step_id: string | null;
  completed_step_ids: string[];
  updated_at: Date;
  client_updated_at: Date;
};

async function ownedChild(userId: string, childId: string) {
  const { rows } = await pool.query<{ user_id: string }>(
    'SELECT user_id FROM children WHERE id = $1',
    [childId],
  );
  const row = rows[0];
  if (!row) {
    return 'missing' as const;
  }
  if (row.user_id !== userId) {
    return 'forbidden' as const;
  }
  return 'ok' as const;
}

async function progressForLesson(childId: string, lessonId: string) {
  const { rows } = await pool.query<ProgressRow>(
    `SELECT l.slug, lp.status, lp.current_step_id, lp.updated_at, lp.client_updated_at,
            COALESCE(
              (
                SELECT json_agg(lsc.step_id)
                FROM lesson_step_completions lsc
                JOIN lesson_steps ls ON ls.id = lsc.step_id
                WHERE lsc.child_id = lp.child_id AND ls.lesson_id = lp.lesson_id
              ),
              '[]'::json
            ) AS completed_step_ids
     FROM lesson_progress lp
     JOIN lessons l ON l.id = lp.lesson_id
     WHERE lp.child_id = $1 AND lp.lesson_id = $2`,
    [childId, lessonId],
  );
  return rows[0] ?? null;
}

function toPayload(row: ProgressRow) {
  return {
    status: row.status,
    current_step_id: row.current_step_id,
    completed_step_ids: row.completed_step_ids ?? [],
    updated_at: row.updated_at,
  };
}

export async function progressRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/children/:childId/progress', async (request, reply) => {
    const params = z
      .object({ childId: z.string().uuid() })
      .safeParse(request.params);
    if (!params.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'childId không hợp lệ.');
    }
    const access = await ownedChild(request.userId, params.data.childId);
    if (access === 'missing') {
      return sendError(reply, 404, 'CHILD_NOT_FOUND', 'Không tìm thấy hồ sơ con.');
    }
    if (access === 'forbidden') {
      return sendError(reply, 403, 'FORBIDDEN', 'Không có quyền với hồ sơ này.');
    }
    const { rows } = await pool.query<ProgressRow>(
      `SELECT l.slug, lp.status, lp.current_step_id, lp.updated_at, lp.client_updated_at,
              COALESCE(
                (
                  SELECT json_agg(lsc.step_id)
                  FROM lesson_step_completions lsc
                  JOIN lesson_steps ls ON ls.id = lsc.step_id
                  WHERE lsc.child_id = lp.child_id AND ls.lesson_id = lp.lesson_id
                ),
                '[]'::json
              ) AS completed_step_ids
       FROM lesson_progress lp
       JOIN lessons l ON l.id = lp.lesson_id
       WHERE lp.child_id = $1`,
      [params.data.childId],
    );
    const data: Record<string, ReturnType<typeof toPayload>> = {};
    for (const row of rows) {
      data[row.slug] = toPayload(row);
    }
    return { data };
  });

  app.put('/children/:childId/lessons/:slug/progress', async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    const body = putSchema.safeParse(request.body);
    if (!params.success || !body.success || !params.data.slug) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.', {
        params: params.success ? undefined : params.error.flatten(),
        body: body.success ? undefined : body.error.flatten(),
      });
    }

    const access = await ownedChild(request.userId, params.data.childId);
    if (access === 'missing') {
      return sendError(reply, 404, 'CHILD_NOT_FOUND', 'Không tìm thấy hồ sơ con.');
    }
    if (access === 'forbidden') {
      return sendError(reply, 403, 'FORBIDDEN', 'Không có quyền với hồ sơ này.');
    }

    const lessonResult = await pool.query<{ id: string }>(
      `SELECT id FROM lessons WHERE slug = $1 AND published`,
      [params.data.slug],
    );
    const lesson = lessonResult.rows[0];
    if (!lesson) {
      return sendError(reply, 404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài học.');
    }

    const stepResult = await pool.query<{ id: string }>(
      'SELECT id FROM lesson_steps WHERE lesson_id = $1',
      [lesson.id],
    );
    const stepIds = new Set(stepResult.rows.map(row => row.id));
    const completed = [...new Set(body.data.completed_step_ids)];
    if (
      (body.data.current_step_id && !stepIds.has(body.data.current_step_id)) ||
      completed.some(id => !stepIds.has(id))
    ) {
      return sendError(
        reply,
        400,
        'STEP_NOT_IN_LESSON',
        'Bước không thuộc bài học này.',
      );
    }

    const clientUpdatedAt = new Date(body.data.client_updated_at);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query<{ client_updated_at: Date }>(
        `SELECT client_updated_at
         FROM lesson_progress
         WHERE child_id = $1 AND lesson_id = $2
         FOR UPDATE`,
        [params.data.childId, lesson.id],
      );
      const stored = existing.rows[0];
      if (
        stored &&
        clientUpdatedAt.getTime() < stored.client_updated_at.getTime()
      ) {
        await client.query('ROLLBACK');
        const current = await progressForLesson(params.data.childId, lesson.id);
        return sendError(
          reply,
          409,
          'PROGRESS_CONFLICT',
          'Tiến độ trên máy chủ mới hơn.',
          { progress: current ? toPayload(current) : null },
        );
      }

      await client.query(
        `INSERT INTO lesson_progress
           (child_id, lesson_id, status, current_step_id, client_updated_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, now())
         ON CONFLICT (child_id, lesson_id) DO UPDATE
           SET status = EXCLUDED.status,
               current_step_id = EXCLUDED.current_step_id,
               client_updated_at = EXCLUDED.client_updated_at,
               updated_at = now()`,
        [
          params.data.childId,
          lesson.id,
          body.data.status,
          body.data.current_step_id,
          clientUpdatedAt,
        ],
      );

      await client.query(
        `DELETE FROM lesson_step_completions
         WHERE child_id = $1
           AND step_id IN (SELECT id FROM lesson_steps WHERE lesson_id = $2)`,
        [params.data.childId, lesson.id],
      );
      for (const stepId of completed) {
        await client.query(
          `INSERT INTO lesson_step_completions (child_id, step_id)
           VALUES ($1, $2)`,
          [params.data.childId, stepId],
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    const saved = await progressForLesson(params.data.childId, lesson.id);
    return { data: saved ? toPayload(saved) : null };
  });
}
