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

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { register } = useSession();
  const [displayName, setDisplayName] = useState('');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (displayName.trim().length === 0) {
      setError('Nhập tên hiển thị.');
      return;
    }
    if (password.length < 8) {
      setError('Mật khẩu cần ít nhất 8 ký tự.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await register(accountFromInput(account), password, displayName.trim());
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
        <Text style={styles.eyebrow}>Tài khoản phụ huynh</Text>
        <Text style={styles.title}>Đăng ký</Text>
        <Text style={styles.subtitle}>
          Tạo tài khoản để lưu tiến độ học của con.
        </Text>
      </View>

      <View style={styles.form}>
        <TextField
          label="Tên hiển thị"
          placeholder="Phụ huynh"
          autoCapitalize="words"
          value={displayName}
          onChangeText={setDisplayName}
        />
        <TextField
          label="Email hoặc số điện thoại"
          placeholder="name@email.com"
          value={account}
          onChangeText={setAccount}
        />
        <TextField
          label="Mật khẩu"
          placeholder="Ít nhất 8 ký tự"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Tạo tài khoản" loading={loading} onPress={submit} />
        <PrimaryButton
          label="Đã có tài khoản? Đăng nhập"
          variant="outline"
          onPress={() => navigation.goBack()}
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