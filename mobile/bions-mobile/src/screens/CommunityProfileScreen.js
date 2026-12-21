import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import Notice from '../components/molecules/Notice';
import Screen from '../components/molecules/Screen';
import { saveMyProfile } from '../services/communityService';
import { useAuthStore } from '../store/useAuthStore';
import { useCommunityStore } from '../store/useCommunityStore';
import { colors, space } from '../theme';
import { checkProfile, suggestHandle } from '../utils/community';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

/**
 * Buat atau ubah profil komunitas (PUT /me/profile). Tidak ada frame khusus di desain; dibutuhkan karena
 * menulis, menyukai, dan mengikuti ditolak server tanpa profil (409 PROFILE_REQUIRED).
 * Params: { then?: { screen: string, params?: object } } = layar yang dibuka setelah profil tersimpan.
 * PUT aman diulang (hasilnya sama), jadi tidak perlu Idempotency-Key.
 *
 * @returns {JSX.Element}
 */
export default function CommunityProfileScreen({ navigation, route }) {
  const then = route.params?.then ?? null;
  const username = useAuthStore((s) => s.user?.username);
  const current = useCommunityStore((s) => s.profile);
  const setProfile = useCommunityStore((s) => s.setProfile);
  const [handle, setHandle] = useState(current?.handle ?? suggestHandle(username));
  const [displayName, setDisplayName] = useState(current?.displayName ?? '');
  const [bio, setBio] = useState(current?.bio ?? '');
  const [issues, setIssues] = useState({});
  const [failure, setFailure] = useState(null);
  const [isSaving, setSaving] = useState(false);
  const controller = useRef(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function save() {
    if (isSaving) return;
    const input = { handle: handle.trim().toLowerCase(), displayName };
    const found = checkProfile(input);
    setIssues(found);
    if (Object.keys(found).length) return;
    controller.current = new AbortController();
    setSaving(true);
    setFailure(null);
    try {
      const saved = await saveMyProfile(
        { handle: input.handle, displayName: displayName.trim(), bio: bio.trim() || null },
        controller.current.signal,
      );
      setProfile(saved);
      if (then) navigation.replace(then.screen, then.params);
      else navigation.goBack();
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (error.code === 'HANDLE_TAKEN' || error.code === 'HANDLE_NOT_ALLOWED') {
        setIssues({ handle: errorMessage(error, { includeReference: false }) });
      } else setFailure(error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen title={texts.profileSetupTitle} onBack={() => navigation.goBack()} contentTop={20}>
      <AppText color={colors.textMuted}>{texts.profileSetupIntro}</AppText>
      {failure ? <Notice kind="error" title={texts.postActionFailed} body={errorMessage(failure)} /> : null}
      <View style={styles.field}>
        <Input
          label={texts.profileHandleLabel}
          value={handle}
          onChangeText={(text) => setHandle(text.toLowerCase())}
          autoCapitalize="none"
          editable={!isSaving}
          error={issues.handle}
        />
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.profileHandleHelp}
        </AppText>
      </View>
      <Input
        label={texts.profileNameLabel}
        value={displayName}
        onChangeText={setDisplayName}
        editable={!isSaving}
        error={issues.displayName}
      />
      <Input label={texts.profileBioLabel} value={bio} onChangeText={setBio} editable={!isSaving} />
      <Button title={texts.profileSave} onPress={save} loading={isSaving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: space.s8,
  },
});
