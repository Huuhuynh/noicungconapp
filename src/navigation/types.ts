export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Register: undefined;
  Main: undefined;
  LessonIntro: { lessonId: string };
  LessonStep: { lessonId: string; stepIndex: number };
  LessonComplete: { lessonId: string };
};

export type MainTabParamList = {
  Home: undefined;
  Library: undefined;
  Profile: undefined;
};