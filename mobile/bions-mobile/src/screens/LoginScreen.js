import { useEffect, useRef, useState } from 'react';
import { Image, Platform, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import Screen from '../components/molecules/Screen';
import { useAuthStore } from '../store/useAuthStore';
import { colors } from '../theme';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

const logoFull = require('../../assets/bions-logo-full.png');

/** Akun demo MVP (guide §1.3). Password tidak pernah ditulis di app. */
const DEMO_USERNAME = 'sim.budi';

/**
 * Frame A1. Backend memakai nama pengguna, bukan email seperti di desain.
 * "Belum punya akun? Daftar" membuka pendaftaran (Tahap 20, fase 2 atas permintaan pemilik).
 * @returns {JSX.Element}
 */
export default function LoginScreen({ navigation, route }) {
  const needsNewCode = route.params?.reason === 'newCode';
  const login = useAuthStore((s) => s.login);
  const notice = useAuthStore((s) => s.notice);
  const [username, setUsername] = useState(DEMO_USERNAME);
  const [password, setPassword] = useState('');
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const controller = useRef(null);
  const canSubmit = username.trim() !== '' && password !== '' && !isSubmitting;

  useEffect(() => () => controller.current?.abort(), []);

  async function handleSubmit() {
    if (!canSubmit) return;
    controller.current = new AbortController();
    setSubmitting(true);
    setError(null);
    try {
      const challenge = await login(
        { username: username.trim(), password, deviceLabel: `BIONS ${Platform.OS}` },
        controller.current.signal,
      );
      if (challenge) {
        setPassword('');
        navigation.setParams({ reason: undefined });
        navigation.navigate('VerifyCode', { challenge });
      }
    } catch (failure) {
      if (failure.name !== 'AbortError') setError(errorMessage(failure));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Image
        source={logoFull}
        style={{ width: 112, height: 44 }}
        resizeMode="contain"
        accessibilityLabel={texts.appName}
      />
      <AppText variant="title">{texts.loginTitle}</AppText>
      <AppText color={colors.textMuted}>{texts.loginSubtitle}</AppText>
      {needsNewCode ? (
        <View accessibilityRole="alert">
          <AppText color={colors.textMuted}>{texts.newCodeHint}</AppText>
        </View>
      ) : null}
      {notice ? (
        <View accessibilityRole="alert">
          <AppText color={colors.amber}>{notice}</AppText>
        </View>
      ) : null}
      <Input
        label={texts.username}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        editable={!isSubmitting}
      />
      <Input
        label={texts.password}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        editable={!isSubmitting}
        onSubmitEditing={handleSubmit}
        error={error}
      />
      <Button title={texts.loginButton} onPress={handleSubmit} disabled={!canSubmit} loading={isSubmitting} />
      <Button
        variant="link"
        title={texts.registerLink}
        onPress={() => navigation.navigate('Register')}
        disabled={isSubmitting}
      />
      <AppText variant="small" color={colors.textSubtle}>
        {texts.noRecovery}
      </AppText>
    </Screen>
  );
}
