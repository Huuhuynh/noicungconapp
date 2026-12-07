import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../api/client';
import type { LessonDetail } from '../api/types';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { colors } from '../theme/colors';
import { useSession } from '../session';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'LessonStep'>;

export function LessonStepScreen({ navigation, route }: Props) {
  const { lessonId, stepIndex } = route.params;
  const { session } = useSession();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api<LessonDetail>(`/v1/lessons/${lessonId}`)
      .then(setLesson)
      .catch(() => setFailed(true));
  }, [lessonId]);

  if (!lesson) {
    return (
      <Screen>
        {failed ? (
          <Text style={styles.error}>Không tìm thấy bài học.</Text>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </Screen>
    );
  }

  const currentLesson = lesson;
  const step = currentLesson.steps[stepIndex];
  const isLast = stepIndex >= currentLesson.steps.length - 1;

  if (!step) {
    return (
      <Screen>
        <Text style={styles.error}>Không tìm thấy bước học.</Text>
      </Screen>
    );
  }

  async function goNext() {
    if (!session) {
      return;
    }
    const completed = currentLesson.steps.slice(0, stepIndex + 1).map(item => item.id);
    setSaving(true);
    setError('');
    try {
      await api(`/v1/children/${session.child.id}/lessons/${lessonId}/progress`, {
        method: 'PUT',
        auth: true,
        body: {
          status: isLast ? 'completed' : 'in_progress',
          current_step_id: isLast ? step.id : currentLesson.steps[stepIndex + 1].id,
          completed_step_ids: completed,
          client_updated_at: new Date().toISOString(),
        },
      });
      if (isLast) {
        navigation.replace('LessonComplete', { lessonId });
        return;
      }
      navigation.replace('LessonStep', {
        lessonId,
        stepIndex: stepIndex + 1,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không lưu được tiến độ.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.progress}>
        Bước {stepIndex + 1}/{lesson.steps.length}
      </Text>
      <View style={styles.progressBarTrack}>
        <View
          style={[
            styles.progressBarFill,
            { width: `${((stepIndex + 1) / lesson.steps.length) * 100}%` },
          ]}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.emoji}>{lesson.slug === 'danh-rang' ? '🪥' : '🍽️'}</Text>
        <Text style={styles.stepTitle}>{step.title}</Text>
        <Text style={styles.instruction}>{step.instruction}</Text>
      </View>

      <View style={styles.footer}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton
          label={isLast ? 'Hoàn thành' : 'Tiếp theo'}
          loading={saving}
          onPress={goNext}
        />
        {stepIndex > 0 ? (
          <PrimaryButton
            label="Quay lại bước trước"
            variant="outline"
            onPress={() =>
              navigation.replace('LessonStep', {
                lessonId,
                stepIndex: stepIndex - 1,
              })
            }
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  progressBarTrack: {
    marginTop: 8,
    marginBottom: 24,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#DCE8FA',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 999,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  emoji: {
    fontSize: 72,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  instruction: {
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  footer: {
    marginTop: 20,
    gap: 10,
  },
  error: {
    marginTop: 24,
    color: colors.danger,
  },
});