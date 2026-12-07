export type User = {
  id: string;
  email: string | null;
  phone: string | null;
  display_name: string;
};

export type AuthSession = {
  user: User;
  tokens: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };
};

export type Child = {
  id: string;
  name: string;
  birth_year: number | null;
  created_at: string;
};

export type LessonSummary = {
  id: string;
  slug: string;
  level: number;
  title: string;
  description: string;
  duration_minutes: number;
  order: number;
};

export type LessonStep = {
  id: string;
  order: number;
  title: string;
  instruction: string;
  audio: { transcript: string | null } | null;
};

export type LessonDetail = LessonSummary & {
  steps: LessonStep[];
};

export type LessonProgress = {
  status: 'in_progress' | 'completed';
  current_step_id: string | null;
  completed_step_ids: string[];
  updated_at: string;
};