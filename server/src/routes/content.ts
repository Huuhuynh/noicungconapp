import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { pool } from '../db.js';
import { sendError } from '../http.js';

type LessonListRow = {
  id: string;
  slug: string;
  level: number;
  title: string;
  description: string;
  duration_minutes: number;
  order: number;
  updated_at: Date;
};

type StepRow = {
  id: string;
  order: number;
  title: string;
  instruction: string;
  image_id: string | null;
  image_url: string | null;
  image_checksum: string | null;
  audio_id: string | null;
  audio_url: string | null;
  duration_ms: number | null;
  transcript: string | null;
  audio_checksum: string | null;
};

function mapStep(row: StepRow) {
  return {
    id: row.id,
    order: row.order,
    title: row.title,
    instruction: row.instruction,
    image: row.image_id
      ? { id: row.image_id, url: row.image_url, checksum: row.image_checksum }
      : null,
    audio: row.audio_id
      ? {
          id: row.audio_id,
          url: row.audio_url,
          duration_ms: row.duration_ms,
          transcript: row.transcript,
          checksum: row.audio_checksum,
        }
      : null,
  };
}

export async function contentRoutes(app: FastifyInstance) {
  app.get('/content/manifest', async () => {
    const { rows } = await pool.query<{ lessons_updated_at: Date | null }>(
      `SELECT max(updated_at) AS lessons_updated_at
       FROM lessons
       WHERE published`,
    );
    const lessonsUpdatedAt = rows[0]?.lessons_updated_at ?? null;
    return {
      data: {
        version: lessonsUpdatedAt?.toISOString() ?? 'empty',
        lessons_updated_at: lessonsUpdatedAt,
      },
    };
  });

  app.get('/levels', async () => {
    const { rows } = await pool.query(
      `SELECT l.id, l.title, l.sort_order,
              count(ls.id)::int AS lesson_count
       FROM levels l
       LEFT JOIN lessons ls
         ON ls.level_id = l.id AND ls.published
       GROUP BY l.id
       ORDER BY l.sort_order`,
    );
    return { data: rows };
  });

  app.get('/levels/:level/lessons', async (request, reply) => {
    const params = z
      .object({ level: z.coerce.number().int().min(1).max(3) })
      .safeParse(request.params);
    if (!params.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Cấp độ không hợp lệ.');
    }
    const { rows } = await pool.query<LessonListRow>(
      `SELECT id, slug, level_id AS level, title, description,
              duration_minutes, sort_order AS "order", updated_at
       FROM lessons
       WHERE level_id = $1 AND published
       ORDER BY sort_order`,
      [params.data.level],
    );
    return { data: rows };
  });

  app.get('/lessons/:slug', async (request, reply) => {
    const params = z
      .object({ slug: z.string().trim().min(1).max(80) })
      .safeParse(request.params);
    if (!params.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Slug không hợp lệ.');
    }
    const lessonResult = await pool.query<LessonListRow>(
      `SELECT id, slug, level_id AS level, title, description,
              duration_minutes, sort_order AS "order", updated_at
       FROM lessons
       WHERE slug = $1 AND published`,
      [params.data.slug],
    );
    const lesson = lessonResult.rows[0];
    if (!lesson) {
      return sendError(reply, 404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài học.');
    }
    const steps = await pool.query<StepRow>(
      `SELECT s.id, s.sort_order AS "order", s.title, s.instruction,
              ia.id AS image_id, ia.cdn_url AS image_url, ia.checksum AS image_checksum,
              aa.id AS audio_id, aa.cdn_url AS audio_url, aa.duration_ms,
              aa.transcript, aa.checksum AS audio_checksum
       FROM lesson_steps s
       LEFT JOIN assets ia
         ON ia.id = s.image_asset_id AND ia.kind = 'image' AND ia.status = 'ready'
       LEFT JOIN assets aa
         ON aa.id = s.audio_asset_id AND aa.kind = 'audio' AND aa.status = 'ready'
       WHERE s.lesson_id = $1
       ORDER BY s.sort_order`,
      [lesson.id],
    );
    return { data: { ...lesson, steps: steps.rows.map(mapStep) } };
  });
}
