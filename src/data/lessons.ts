export type LessonStep = {
  title: string;
  instruction: string;
  emoji: string;
};

export type Lesson = {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  description: string;
  durationMinutes: number;
  steps: LessonStep[];
};

export const lessons: Lesson[] = [
  {
    id: 'danh-rang',
    title: 'Đánh răng',
    level: 1,
    description: 'Học các bước đánh răng buổi sáng và buổi tối.',
    durationMinutes: 5,
    steps: [
      {
        title: 'Bước 1',
        instruction: 'Lấy bàn chải và kem đánh răng.',
        emoji: '🪥',
      },
      {
        title: 'Bước 2',
        instruction: 'Bóp một chút kem đánh răng lên bàn chải.',
        emoji: '🧴',
      },
      {
        title: 'Bước 3',
        instruction: 'Đánh răng nhẹ nhàng trong 2 phút.',
        emoji: '✨',
      },
      {
        title: 'Bước 4',
        instruction: 'Súc miệng và cất bàn chải gọn gàng.',
        emoji: '💧',
      },
    ],
  },
  {
    id: 'don-ban-an',
    title: 'Tự dọn bàn ăn',
    level: 1,
    description: 'Sắp xếp đồ dùng sau bữa ăn.',
    durationMinutes: 6,
    steps: [
      {
        title: 'Bước 1',
        instruction: 'Gom đĩa và bát vào một chỗ.',
        emoji: '🍽️',
      },
      {
        title: 'Bước 2',
        instruction: 'Lau bàn ăn bằng khăn sạch.',
        emoji: '🧽',
      },
    ],
  },
];

export function getLessonById(id: string): Lesson | undefined {
  return lessons.find(lesson => lesson.id === id);
}

export function getLessonsByLevel(level: 1 | 2 | 3): Lesson[] {
  return lessons.filter(lesson => lesson.level === level);
}