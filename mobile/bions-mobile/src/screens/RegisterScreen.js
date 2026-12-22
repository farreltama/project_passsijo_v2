import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import Notice from '../components/molecules/Notice';
import Screen from '../components/molecules/Screen';
import { register } from '../services/onboardingService';
import { useAuthStore } from '../store/useAuthStore';
import { colors } from '../theme';
import { errorMessage } from '../utils/errors';
import { checkRegister } from '../utils/onboarding';
import { texts } from '../utils/texts';

/**
 * Daftar akun baru (Tahap 20, sebelum frame A3). Setelah server membuat pengguna, app langsung masuk dengan
 * data yang sama; perangkat baru selalu diminta kode email (frame A2). Kata sandi hanya ada di memori layar ini.
 *
 * @returns {JSX.Element}
 */
export default function RegisterScreen({ navigation }) {
  const login = useAuthStore((s) => s.login);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [issues, setIssues] = useState({});
  const [failure, setFailure] = useState(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const controller = useRef(null);
  /** Pengguna sudah dibuat server: percobaan berikutnya hanya mengulang langkah masuk. */
  const registered = useRef(false);

  useEffect(() => () => controller.current?.abort(), []);

  async function submit() {
    if (isSubmitting) return;
    const input = { username: username.trim().toLowerCase(), email: email.trim(), password };
    const found = checkRegister(input);
    setIssues(found);
    if (Object.keys(found).length) return;
    controller.current = new AbortController();
    setSubmitting(true);
    setFailure(null);
    try {
      if (!registered.current) {
        await register(input, controller.current.signal);
        registered.current = true;
      }
      const challenge = await login(
        { username: input.username, password, deviceLabel: `BIONS ${Platform.OS}` },
        controller.current.signal,
      );
      setPassword('');
      if (challenge) navigation.replace('VerifyCode', { challenge });
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (error.code === 'USERNAME_TAKEN') setIssues({ username: errorMessage(error, { includeReference: false }) });
      else if (error.code === 'EMAIL_TAKEN') setIssues({ email: errorMessage(error, { includeReference: false }) });
      else setFailure(error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen title={texts.registerTitle} onBack={() => navigation.goBack()}>
      <AppText color={colors.textMuted}>{texts.registerIntro}</AppText>
      {failure ? <Notice kind="error" title={texts.registerFailed} body={errorMessage(failure)} /> : null}
      <Input
        label={texts.username}
        value={username}
        onChangeText={setUsername}
        editable={!isSubmitting && !registered.current}
        autoCapitalize="none"
        placeholder={texts.registerUsernameHelp}
        error={issues.username}
      />
      <Input
        label={texts.registerEmail}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        placeholder={texts.registerEmailHelp}
        editable={!isSubmitting}
        error={issues.email}
      />
      <Input
        label={texts.password}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        placeholder={texts.registerPasswordHelp}
        editable={!isSubmitting}
        onSubmitEditing={submit}
        error={issues.password}
      />
      <AppText variant="caption" color={colors.textSubtle}>
        {texts.registerNote}
      </AppText>
      <Button
        title={texts.registerButton}
        onPress={submit}
        loading={isSubmitting}
        loadingTitle={texts.registerSending}
      />
    </Screen>
  );
}
