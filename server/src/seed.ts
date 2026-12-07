import { pool } from './db.js';

const danhRang = '11111111-1111-4111-8111-111111111111';
const donBanAn = '22222222-2222-4222-8222-222222222222';

const steps = {
  brush1: '11111111-1111-4111-8111-111111111101',
  brush2: '11111111-1111-4111-8111-111111111102',
  brush3: '11111111-1111-4111-8111-111111111103',
  brush4: '11111111-1111-4111-8111-111111111104',
  table1: '22222222-2222-4222-8222-222222222201',
  table2: '22222222-2222-4222-8222-222222222202',
};

async function seed() {
  await pool.query(`
    INSERT INTO levels (id, title, sort_order) VALUES
      (1, 'Cấp độ 1', 1),
      (2, 'Cấp độ 2', 2),
      (3, 'Cấp độ 3', 3)
    ON CONFLICT (id) DO UPDATE
      SET title = EXCLUDED.title, sort_order = EXCLUDED.sort_order
  `);

  await pool.query(
    `INSERT INTO lessons (id, slug, level_id, title, description, duration_minutes, sort_order, published)
     VALUES
       ($1, 'danh-rang', 1, 'Đánh răng', 'Học các bước đánh răng buổi sáng và buổi tối.', 5, 10, true),
       ($2, 'don-ban-an', 1, 'Tự dọn bàn ăn', 'Sắp xếp đồ dùng sau bữa ăn.', 6, 20, true)
     ON CONFLICT (slug) DO UPDATE
       SET title = EXCLUDED.title,
           description = EXCLUDED.description,
           duration_minutes = EXCLUDED.duration_minutes,
           sort_order = EXCLUDED.sort_order,
           published = EXCLUDED.published,
           updated_at = now()`,
    [danhRang, donBanAn],
  );

  const stepRows = [
    [steps.brush1, danhRang, 1, 'Bước 1', 'Lấy bàn chải và kem đánh răng.'],
    [steps.brush2, danhRang, 2, 'Bước 2', 'Bóp một chút kem đánh răng lên bàn chải.'],
    [steps.brush3, danhRang, 3, 'Bước 3', 'Đánh răng nhẹ nhàng trong 2 phút.'],
    [steps.brush4, danhRang, 4, 'Bước 4', 'Súc miệng và cất bàn chải gọn gàng.'],
    [steps.table1, donBanAn, 1, 'Bước 1', 'Gom đĩa và bát vào một chỗ.'],
    [steps.table2, donBanAn, 2, 'Bước 2', 'Lau bàn ăn bằng khăn sạch.'],
  ];

  for (const [id, lessonId, order, title, instruction] of stepRows) {
    await pool.query(
      `INSERT INTO lesson_steps (id, lesson_id, sort_order, title, instruction)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE
         SET title = EXCLUDED.title,
             instruction = EXCLUDED.instruction,
             sort_order = EXCLUDED.sort_order`,
      [id, lessonId, order, title, instruction],
    );
  }

  console.log('seeded levels and lessons');
}

seed()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
