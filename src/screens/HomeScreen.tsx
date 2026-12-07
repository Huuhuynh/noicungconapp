import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type { LessonProgress, LessonSummary } from '../api/types';
import { Screen } from '../components/Screen';
import { colors } from '../theme/colors';
import { useSession } from '../session';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function HomeScreen({ navigation }: Props) {
  const { session } = useSession();
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({});
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!session) {
        return () => {
          active = false;
        };
      }
      Promise.all([
        api<LessonSummary[]>('/v1/levels/1/lessons', { auth: true }),
        api<Record<string, LessonProgress>>(
          `/v1/children/${session.child.id}/progress`,
          { auth: true },
        ),
      ])
        .then(([nextLessons, nextProgress]) => {
          if (!active) {
            return;
          }
          setLessons(nextLessons);
          setProgress(nextProgress);
          setError('');
        })
        .catch(() => {
          if (active) {
            setError('Không tải được bài học. API cần đang chạy ở cổng 4000.');
          }
        });
      return () => {
        active = false;
      };
    }, [session]),
  );

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Xin chào, {session?.user.display_name ?? 'phụ huynh'}
        </Text>
        <Text style={styles.title}>Cấp độ 1</Text>
        <Text style={styles.subtitle}>
          Chọn một bài học để bắt đầu luyện tập hôm nay.
        </Text>
      </View>

      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Thư viện hình AAC</Text>
        <Text style={styles.bannerText}>
          Dùng hình ảnh minh họa để con dễ giao tiếp hơn.
        </Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.list}>
        {lessons.map(lesson => {
          const state = progress[lesson.slug]?.status;
          return (
            <Pressable
              key={lesson.id}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed,
              ]}
              onPress={() =>
                navigation.navigate('LessonIntro', { lessonId: lesson.slug })
              }>
              <View style={styles.cardIcon}>
                <Text style={styles.cardEmoji}>
                  {lesson.slug === 'danh-rang' ? '🪥' : '🍽️'}
                </Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle}>{lesson.title}</Text>
                <Text style={styles.cardDescription}>{lesson.description}</Text>
                <Text style={styles.cardMeta}>
                  ~{lesson.duration_minutes} phút
                  {state === 'completed' ? ' · Đã xong' : ''}
                  {state === 'in_progress' ? ' · Đang học' : ''}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 12,
    marginBottom: 20,
    gap: 6,
  },
  greeting: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  banner: {
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#D6E8FF',
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 4,
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  list: {
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardIcon: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardEmoji: {
    fontSize: 26,
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  cardMeta: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  error: {
    color: colors.danger,
    marginBottom: 12,
  },
});