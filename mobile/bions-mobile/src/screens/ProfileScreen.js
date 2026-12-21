import { Fragment, useEffect } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Avatar from '../components/atoms/Avatar';
import Divider from '../components/molecules/Divider';
import InlineError from '../components/molecules/InlineError';
import MenuRow from '../components/molecules/MenuRow';
import PageHeader from '../components/molecules/PageHeader';
import Skeleton from '../components/atoms/Skeleton';
import Screen from '../components/molecules/Screen';
import { useAccountStore } from '../store/useAccountStore';
import { useAuthStore } from '../store/useAuthStore';
import { useCommunityStore } from '../store/useCommunityStore';
import { colors, space } from '../theme';
import { formatDateWib } from '../utils/datetime';
import { texts } from '../utils/texts';

/**
 * Profil (frame A6). Data: pengguna dari GET /me (sudah dimuat saat masuk), akun dan run aktif dari
 * GET /accounts (store akun). Semua menu membuka layarnya (Tahap 17–20).
 * Keluar meminta konfirmasi dulu karena menghapus sesi di perangkat ini.
 *
 * @param {object} props
 * @param {any} props.navigation
 * @returns {JSX.Element}
 */
export default function ProfileScreen({ navigation }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const accountStatus = useAccountStore((s) => s.status);
  const accountLabel = useAccountStore((s) => s.accountLabel);
  const paperRunId = useAccountStore((s) => s.activePaperRunId);
  const runStartedAt = useAccountStore((s) => s.runStartedAt);
  const accountError = useAccountStore((s) => s.error);
  const loadAccount = useAccountStore((s) => s.load);
  const communityProfile = useCommunityStore((s) => s.profile);
  const communityStatus = useCommunityStore((s) => s.status);
  const loadCommunityProfile = useCommunityStore((s) => s.loadProfile);

  useEffect(() => {
    if (communityStatus === 'idle') loadCommunityProfile();
  }, [communityStatus, loadCommunityProfile]);

  const confirmLogout = () =>
    Alert.alert(texts.logoutConfirmTitle, texts.logoutConfirmBody, [
      { text: texts.cancel, style: 'cancel' },
      {
        text: texts.logoutButton,
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);

  let accountRow;
  if (accountStatus === 'ready') {
    const since = runStartedAt ? formatDateWib(runStartedAt) : '';
    accountRow = (
      <MenuRow
        icon="wallet"
        title={accountLabel ?? texts.simulationAccount}
        subtitle={texts.runSince(paperRunId, since)}
        accessibilityHint={texts.openPortfolioHint}
        onPress={() => navigation.navigate('Invest', { tab: 'portfolio' })}
      />
    );
  } else if (accountStatus === 'error') {
    accountRow = (
      <View style={styles.padded}>
        <InlineError title={texts.accountErrorTitle} error={accountError} onRetry={loadAccount} />
      </View>
    );
  } else if (accountStatus === 'empty') {
    accountRow = (
      <MenuRow
        icon="wallet"
        title={texts.onboardingCta}
        subtitle={texts.accountEmpty}
        onPress={() => navigation.navigate('OnboardingConsent')}
      />
    );
  } else {
    accountRow = (
      <View style={styles.skeletonRow} accessibilityState={{ busy: true }} accessibilityLabel={texts.accountLoading}>
        <Skeleton width={24} height={24} />
        <View style={styles.skeletonText}>
          <Skeleton width={160} height={16} />
          <Skeleton width={120} height={12} />
        </View>
      </View>
    );
  }

  const groups = [
    {
      key: 'simulation',
      title: texts.profileGroupSimulation,
      rows: [
        { key: 'account', node: accountRow },
        {
          key: 'funds',
          icon: 'arrow-circle-down',
          title: texts.menuFunds,
          subtitle: texts.menuFundsSub,
          onPress: () => navigation.navigate('Funds'),
        },
        {
          key: 'documents',
          icon: 'file-text',
          title: texts.menuDocuments,
          subtitle: texts.menuDocumentsSub,
          onPress: () => navigation.navigate('Documents'),
        },
      ],
    },
    {
      key: 'account',
      title: texts.profileGroupAccount,
      rows: [
        {
          key: 'community',
          icon: 'users-three',
          title: texts.profileSetupTitle,
          subtitle: communityProfile ? `@${communityProfile.handle}` : texts.menuCommunitySub,
          onPress: () => navigation.navigate('CommunityProfile'),
        },
        {
          key: 'notifications',
          icon: 'bell',
          title: texts.notificationsTitle,
          onPress: () => navigation.navigate('Notifications'),
        },
        {
          key: 'settings',
          icon: 'gear-six',
          title: texts.menuSettings,
          subtitle: texts.menuSettingsSub,
          onPress: () => navigation.navigate('Settings'),
        },
        {
          key: 'consents',
          icon: 'shield-check',
          title: texts.menuConsents,
          onPress: () => navigation.navigate('Consents'),
        },
      ],
    },
    {
      key: 'help',
      title: texts.profileGroupHelp,
      rows: [
        {
          key: 'help',
          icon: 'lifebuoy',
          title: texts.menuHelp,
          subtitle: texts.menuHelpSub,
          onPress: () => navigation.navigate('Help'),
        },
      ],
    },
  ];

  return (
    <Screen header={<PageHeader title={texts.tabProfile} />} fullWidth noBottomInset>
      <View style={styles.identity} accessible accessibilityLabel={texts.profileIdentity(user?.username, user?.email)}>
        <Avatar name={user?.username} />
        <View style={styles.identityText}>
          <AppText variant="title" numberOfLines={1}>
            {user?.username ?? ''}
          </AppText>
          {user?.email ? (
            <AppText variant="small" color={colors.textSubtle} numberOfLines={1}>
              {user.email}
            </AppText>
          ) : null}
        </View>
      </View>

      {groups.map((group) => (
        <View key={group.key}>
          <View style={styles.groupTitle} accessibilityRole="header">
            <AppText variant="small" color={colors.textSubtle}>
              {group.title}
            </AppText>
          </View>
          {group.rows.map((row, index) => (
            <Fragment key={row.key}>
              {index > 0 ? <Divider kind="menu" /> : null}
              {row.node ?? <MenuRow icon={row.icon} title={row.title} subtitle={row.subtitle} onPress={row.onPress} />}
            </Fragment>
          ))}
        </View>
      ))}

      <Divider kind="section" />
      <MenuRow icon="sign-out" title={texts.logoutButton} danger onPress={confirmLogout} />
      <View style={styles.bottom} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Frame A6 "Identitas": padding 16/20, jarak avatar–teks 16. */
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s16,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
  },
  identityText: {
    flex: 1,
    gap: space.s4,
  },
  /** Frame A6 "Grup …": latar canvas, padding 20/20/8/20. */
  groupTitle: {
    backgroundColor: colors.canvas,
    paddingTop: space.s20,
    paddingBottom: space.s8,
    paddingHorizontal: space.s20,
  },
  padded: {
    padding: space.s20,
  },
  skeletonRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s16,
    paddingHorizontal: space.s20,
  },
  skeletonText: {
    gap: space.s8,
  },
  bottom: {
    height: space.s32,
  },
});
