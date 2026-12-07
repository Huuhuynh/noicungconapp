import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ApiError } from '../api/client';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { TextField } from '../components/TextField';
import type { RootStackParamList } from '../navigation/types';
import { accountFromInput, useSession } from '../session';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { signIn } = useSession();
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    setLoading(true);
    setError('');
    try {
      await signIn(accountFromInput(account), password);
      navigation.replace('Main');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không kết nối được máy chủ.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Chào mừng trở lại</Text>
        <Text style={styles.title}>Đăng nhập</Text>
        <Text style={styles.subtitle}>
          Dùng tài khoản phụ huynh để tiếp tục học cùng con.
        </Text>
      </View>

      <View style={styles.form}>
        <TextField
          label="Email hoặc số điện thoại"
          placeholder="name@email.com"
          value={account}
          onChangeText={setAccount}
        />
        <TextField
          label="Mật khẩu"
          placeholder="••••••••"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Đăng nhập" loading={loading} onPress={handleLogin} />
        <PrimaryButton
          label="Đăng ký tài khoản mới"
          variant="outline"
          onPress={() => navigation.navigate('Register')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 32,
    marginBottom: 28,
    gap: 8,
  },
  eyebrow: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  form: {
    gap: 16,
    marginBottom: 24,
  },
  actions: {
    gap: 12,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});