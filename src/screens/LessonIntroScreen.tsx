import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type { LessonDetail } from '../api/types';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'LessonIntro'>;

export function LessonIntroScreen({ navigation, route }: Props) {
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api<LessonDetail>(`/v1/lessons/${route.params.lessonId}`)
      .then(setLesson)
      .catch(() => setFailed(true));
  }, [route.params.lessonId]);

  if (!lesson) {
    return (
      <Screen>
        {failed ? (
          <Text style={styles.error}>Không tìm thấy bài học.</Text>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
        <PrimaryButton label="Quay lại" onPress={() => navigation.goBack()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.emoji}>
          {lesson.slug === 'danh-rang' ? '🪥' : '🍽️'}
        </Text>
      </View>
      <Text style={styles.level}>Cấp độ {lesson.level}</Text>
      <Text style={styles.title}>{lesson.title}</Text>
      <Text style={styles.description}>{lesson.description}</Text>

      <View style={styles.metaCard}>
        <Text style={styles.metaLabel}>Số bước</Text>
        <Text style={styles.metaValue}>{lesson.steps.length}</Text>
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label="Bắt đầu bài học"
          onPress={() =>
            navigation.navigate('LessonStep', {
              lessonId: lesson.slug,
              stepIndex: 0,
            })
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginTop: 16,
    width: 120,
    height: 120,
    borderRadius: 28,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emoji: {
    fontSize: 56,
  },
  level: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  metaCard: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  metaLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  metaValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 24,
  },
  error: {
    marginTop: 24,
    marginBottom: 16,
    color: colors.danger,
    fontSize: 16,
  },
});