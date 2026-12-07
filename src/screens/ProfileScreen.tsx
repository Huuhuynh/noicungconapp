import { StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useSession } from '../session';
import { colors } from '../theme/colors';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function ProfileScreen({ navigation }: Props) {
  const { session, signOut } = useSession();

  return (
    <Screen>
      <Text style={styles.title}>{session?.user.display_name ?? 'Phụ huynh'}</Text>
      <Text style={styles.line}>
        {session?.user.email ?? session?.user.phone ?? 'Chưa có liên hệ'}
      </Text>
      <Text style={styles.line}>Hồ sơ con: {session?.child.name ?? 'Bé'}</Text>
      <View style={styles.footer}>
        <PrimaryButton
          label="Đăng xuất"
          variant="outline"
          onPress={async () => {
            await signOut();
            navigation.getParent()?.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          }}
        />
      </View>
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
  line: { fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  footer: { marginTop: 'auto' },
});