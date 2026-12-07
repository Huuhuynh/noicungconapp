import { StyleSheet, Text } from 'react-native';
import { Screen } from '../components/Screen';
import { colors } from '../theme/colors';

type PlaceholderTabScreenProps = {
  title: string;
  description: string;
};

export function PlaceholderTabScreen({
  title,
  description,
}: PlaceholderTabScreenProps) {
  return (
    <Screen>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 24,
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },
});