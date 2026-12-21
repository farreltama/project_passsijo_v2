import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Avatar from '../components/atoms/Avatar';
import Skeleton from '../components/atoms/Skeleton';
import ChipGroup from '../components/molecules/ChipGroup';
import Divider from '../components/molecules/Divider';
import EmptyState from '../components/molecules/EmptyState';
import InlineError from '../components/molecules/InlineError';
import PageHeader from '../components/molecules/PageHeader';
import Pager from '../components/molecules/Pager';
import PostCard from '../components/molecules/PostCard';
import ReportSheet from '../components/molecules/ReportSheet';
import Screen from '../components/molecules/Screen';
import StaleNotice from '../components/molecules/StaleNotice';
import Toast from '../components/molecules/Toast';
import { COMMUNITY_PAGE_SIZE, useFeed, useInstrumentDirectory } from '../hooks/useCommunityData';
import { useFocusReload } from '../hooks/useFocusReload';
import { useUnreadCount } from '../hooks/useHomeData';
import { usePostActions } from '../hooks/usePostActions';
import { useCommunityStore } from '../store/useCommunityStore';
import { colors, radius, space } from '../theme';
import { texts } from '../utils/texts';

/**
 * Tab Komunitas (frame C1): kotak "Bagikan ide atau pertanyaan", filter Terbaru | Diikuti, feed termoderasi.
 * Postingan saya yang masih ditinjau tampil paling atas dengan label (hanya saya yang melihatnya).
 * Urutan state: memuat → error → kosong → isi (+ basi). Params tab: { scope?, page?, toast? }.
 *
 * @returns {JSX.Element}
 */
export default function CommunityScreen({ navigation, route }) {
  const scope = route.params?.scope ?? 'all';
  const page = route.params?.page ?? 1;
  const toast = route.params?.toast ?? null;
  const focusTick = useFocusReload();
  const [pullTick, setPullTick] = useState(0);
  const [reportTarget, setReportTarget] = useState(null);
  const [localToast, setLocalToast] = useState(null);
  const profile = useCommunityStore((s) => s.profile);
  const unread = useUnreadCount(focusTick);
  const feed = useFeed(scope, page, focusTick + pullTick);
  const directory = useInstrumentDirectory();
  const data = feed.data;
  const actions = usePostActions(navigation, data);

  const posts = data ? [...data.held, ...data.page.data] : [];
  const openPost = (post) => navigation.navigate('PostDetail', { postId: post.postId });
  const compose = () =>
    actions.withProfile(() => navigation.navigate('Compose', { mode: 'post' }), {
      screen: 'Compose',
      params: { mode: 'post' },
    });
  const symbolAction = (symbol) => {
    const instrument = directory.data?.find((item) => item.symbol === symbol);
    return instrument
      ? () => navigation.navigate('StockDetail', { instrumentId: instrument.instrumentId, symbol })
      : null;
  };
  const hideToast = useCallback(() => {
    setLocalToast(null);
    navigation.setParams({ toast: undefined });
  }, [navigation]);

  const shownToast = localToast ?? toast;
  const header = (
    <View>
      <View style={styles.top}>
        {shownToast ? <Toast message={shownToast} onHide={hideToast} /> : null}
        <View style={styles.composer}>
          <Avatar name={profile?.displayName} />
          <Pressable
            onPress={compose}
            accessibilityRole="button"
            accessibilityLabel={texts.communityComposerPrompt}
            style={({ pressed }) => [styles.prompt, pressed && styles.pressed]}
          >
            <AppText color={colors.textSubtle}>{texts.communityComposerPrompt}</AppText>
          </Pressable>
        </View>
        <ChipGroup
          label={texts.communityFilterLabel}
          items={[
            { key: 'all', label: texts.communityLatest },
            { key: 'following', label: texts.communityFollowing },
          ]}
          value={scope}
          onChange={(next) => navigation.setParams({ scope: next, page: 1 })}
        />
        {data && feed.error ? (
          <StaleNotice updatedAt={feed.updatedAt} error={feed.error} onRetry={feed.refetch} />
        ) : null}
      </View>
      <Divider kind="section" />
    </View>
  );

  let empty = null;
  if (!data && feed.isLoading) {
    empty = (
      <View>
        {[0, 1].map((row) => (
          <View key={row} style={styles.skeleton}>
            <Skeleton width="40%" height={16} />
            <Skeleton width="90%" height={16} />
            <Skeleton width="70%" height={16} />
          </View>
        ))}
      </View>
    );
  } else if (!data && feed.error) {
    empty = (
      <View style={styles.padded}>
        <InlineError title={texts.communityErrorTitle} error={feed.error} onRetry={feed.refetch} />
      </View>
    );
  } else if (data) {
    const following = scope === 'following';
    empty = (
      <View style={styles.emptyState}>
        <EmptyState
          icon="users-three"
          title={following ? texts.communityFollowingEmptyTitle : texts.communityEmptyTitle}
          body={following ? texts.communityFollowingEmptyBody : texts.communityEmptyBody}
          actionLabel={following ? undefined : texts.communityWrite}
          onAction={following ? undefined : compose}
        />
      </View>
    );
  }

  const footer = data ? (
    <View>
      {posts.length ? <Divider kind="section" /> : null}
      <Pager
        page={data.page.page}
        pageSize={data.page.pageSize ?? COMMUNITY_PAGE_SIZE}
        total={data.page.total}
        onChange={(next) => navigation.setParams({ page: next })}
      />
      <View style={styles.note}>
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.communityNote}
        </AppText>
      </View>
    </View>
  ) : null;

  return (
    <Screen
      header={
        <PageHeader
          title={texts.communityTitle}
          action={{ icon: 'pencil-simple', label: texts.communityWrite, onPress: compose }}
          unreadCount={unread.data ?? 0}
          onPressNotifications={() => navigation.navigate('Notifications')}
        />
      }
      noBottomInset
      scroll={false}
    >
      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.postId)}
        renderItem={({ item }) => {
          const post = actions.apply(item);
          return (
            <PostCard
              post={post}
              onOpen={() => openPost(post)}
              onLike={() => actions.toggleLike(post)}
              likeBusy={actions.isLikeBusy(post.postId)}
              onReply={() => openPost(post)}
              onReport={() => setReportTarget({ postId: post.postId, revisionNo: post.revisionNo })}
              symbolAction={symbolAction}
            />
          );
        }}
        ItemSeparatorComponent={() => <Divider kind="section" />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        refreshControl={
          <RefreshControl
            refreshing={pullTick > 0 && feed.isLoading}
            onRefresh={() => setPullTick((tick) => tick + 1)}
            tintColor={colors.tealDark}
          />
        }
      />
      <ReportSheet
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(message) => {
          setReportTarget(null);
          setLocalToast(message);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Frame C1: penulis cepat + filter, padding 8/20/16, jarak 12. */
  top: {
    paddingTop: space.s8,
    paddingBottom: space.s16,
    paddingHorizontal: space.s20,
    gap: space.s12,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
  },
  prompt: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.s16,
    borderRadius: radius.pill,
    backgroundColor: colors.canvas,
  },
  pressed: {
    opacity: 0.7,
  },
  padded: {
    padding: space.s20,
  },
  skeleton: {
    gap: space.s8,
    padding: space.s20,
  },
  emptyState: {
    paddingTop: space.s32,
  },
  note: {
    paddingTop: space.s12,
    paddingBottom: space.s32,
    paddingHorizontal: space.s20,
  },
});
