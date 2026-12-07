import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { LessonDetail } from '../api/types';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'LessonComplete'>;

export function LessonCompleteScreen({ navigation, route }: Props) {
  const [title, setTitle] = useState('bài học');

  useEffect(() => {
    api<LessonDetail>(`/v1/lessons/${route.params.lessonId}`)
      .then(lesson => setTitle(lesson.title))
      .catch(() => undefined);
  }, [route.params.lessonId]);

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={styles.emoji}>🎉</Text>
        <Text style={styles.title}>Tuyệt vời!</Text>
        <Text style={styles.subtitle}>
          {`Bạn đã hoàn thành bài học “${title}”.`}
        </Text>
      </View>
      <PrimaryButton
        label="Về trang chủ"
        onPress={() =>
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  emoji: {
    fontSize: 72,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    color: colors.textSecondary,
  },
});