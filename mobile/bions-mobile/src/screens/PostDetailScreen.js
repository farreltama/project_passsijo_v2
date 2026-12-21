import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Skeleton from '../components/atoms/Skeleton';
import AppHeader from '../components/molecules/AppHeader';
import Divider from '../components/molecules/Divider';
import FollowButton from '../components/molecules/FollowButton';
import InlineError from '../components/molecules/InlineError';
import PostCard from '../components/molecules/PostCard';
import ReplyRow from '../components/molecules/ReplyRow';
import ReportSheet from '../components/molecules/ReportSheet';
import Screen from '../components/molecules/Screen';
import StaleNotice from '../components/molecules/StaleNotice';
import Toast from '../components/molecules/Toast';
import { useInstrumentDirectory, usePost, useReplies } from '../hooks/useCommunityData';
import { useFocusReload } from '../hooks/useFocusReload';
import { usePostActions } from '../hooks/usePostActions';
import { useCommunityStore } from '../store/useCommunityStore';
import { colors, radius, space } from '../theme';
import { texts } from '../utils/texts';

/**
 * Detail postingan (frame C2, C2c, C3, C3b): postingan dengan versi, tombol Ikuti, balasan (yang disembunyikan
 * moderator tampil sebagai keterangan), lalu kolom "Tulis balasan" yang menempel di bawah.
 * Params: { postId, toast? }.
 *
 * @returns {JSX.Element}
 */
export default function PostDetailScreen({ navigation, route }) {
  const { postId } = route.params;
  const toast = route.params?.toast ?? null;
  const focusTick = useFocusReload();
  const [pullTick, setPullTick] = useState(0);
  const [reportTarget, setReportTarget] = useState(null);
  const [localToast, setLocalToast] = useState(null);
  const reloadKey = focusTick + pullTick;
  const profileStatus = useCommunityStore((s) => s.status);
  const postQuery = usePost(postId, reloadKey);
  const replies = useReplies(postId, reloadKey);
  const directory = useInstrumentDirectory();
  const actions = usePostActions(navigation, postQuery.data);

  const post = postQuery.data ? actions.apply(postQuery.data) : null;
  const canReply = post?.status === 'PUBLISHED';
  const replyParams = { mode: 'reply', postId };
  const writeReply = () =>
    actions.withProfile(() => navigation.navigate('Compose', replyParams), { screen: 'Compose', params: replyParams });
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

  const header = (
    <AppHeader
      title={texts.postTitle}
      onBack={() => navigation.goBack()}
      rightAction={
        post && !post.isMine && canReply
          ? {
              icon: 'dots-three',
              label: texts.postReport,
              onPress: () => setReportTarget({ postId, revisionNo: post.revisionNo }),
            }
          : undefined
      }
    />
  );

  if (!post) {
    return (
      <Screen header={header}>
        {postQuery.error ? (
          <InlineError title={texts.postErrorTitle} error={postQuery.error} onRetry={postQuery.refetch} />
        ) : (
          <View style={styles.skeleton} accessibilityState={{ busy: true }}>
            <Skeleton width="40%" height={16} />
            <Skeleton width="100%" height={16} />
            <Skeleton width="80%" height={16} />
          </View>
        )}
      </Screen>
    );
  }

  const shownToast = localToast ?? toast;
  const replyList = replies.data?.data ?? [];
  const listHeader = (
    <View>
      {shownToast || postQuery.error ? (
        <View style={styles.notices}>
          {shownToast ? <Toast message={shownToast} onHide={hideToast} /> : null}
          {postQuery.error ? (
            <StaleNotice updatedAt={postQuery.updatedAt} error={postQuery.error} onRetry={postQuery.refetch} />
          ) : null}
        </View>
      ) : null}
      <PostCard
        post={post}
        variant="detail"
        authorAction={
          <FollowButton
            author={post.author}
            enabled={!post.isMine && (profileStatus === 'ready' || profileStatus === 'none')}
            needsProfile={profileStatus === 'none'}
            reloadKey={reloadKey}
            onNeedProfile={() => actions.askProfile()}
          />
        }
        onLike={() => actions.toggleLike(post)}
        likeBusy={actions.isLikeBusy(post.postId)}
        onReply={writeReply}
        onReport={() => setReportTarget({ postId, revisionNo: post.revisionNo })}
        symbolAction={symbolAction}
      />
      <Divider kind="section" />
      <View style={styles.repliesTitle} accessibilityRole="header">
        <AppText variant="sectionTitle">{texts.repliesTitle(replies.data?.total ?? post.replyCount ?? 0)}</AppText>
      </View>
      {replies.error && !replies.data ? (
        <View style={styles.padded}>
          <InlineError title={texts.repliesErrorTitle} error={replies.error} onRetry={replies.refetch} />
        </View>
      ) : null}
    </View>
  );

  const footer = canReply ? (
    <View style={styles.replyBar}>
      <Pressable
        onPress={writeReply}
        accessibilityRole="button"
        accessibilityLabel={texts.writeReply}
        style={({ pressed }) => [styles.replyField, pressed && styles.pressed]}
      >
        <AppText color={colors.textSubtle}>{texts.writeReply}</AppText>
      </Pressable>
    </View>
  ) : null;

  return (
    <Screen header={header} scroll={false} footer={footer}>
      <FlatList
        data={replyList}
        keyExtractor={(item) => String(item.postId)}
        renderItem={({ item }) => <ReplyRow reply={item} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          replies.data ? (
            <View style={styles.padded}>
              <AppText variant="small" color={colors.textSubtle}>
                {texts.repliesEmpty}
              </AppText>
            </View>
          ) : null
        }
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={pullTick > 0 && postQuery.isLoading}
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
  skeleton: {
    gap: space.s8,
  },
  notices: {
    paddingTop: space.s8,
    paddingHorizontal: space.s20,
    gap: space.s8,
  },
  repliesTitle: {
    paddingTop: space.s16,
    paddingBottom: space.s4,
    paddingHorizontal: space.s20,
  },
  padded: {
    paddingHorizontal: space.s20,
    paddingVertical: space.s12,
  },
  list: {
    paddingBottom: space.s24,
  },
  /** Balasan dipisah garis tipis yang sejajar margin layar (frame C2). */
  separator: {
    height: 1,
    marginHorizontal: space.s20,
    backgroundColor: colors.line,
  },
  /** Frame C2 "Tulis balasan": kolom kapsul 48 yang menempel di bawah, garis atas. */
  replyBar: {
    paddingVertical: space.s8,
    paddingHorizontal: space.s20,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.surface,
  },
  replyField: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.s16,
    borderRadius: radius.pill,
    backgroundColor: colors.canvas,
  },
  pressed: {
    opacity: 0.7,
  },
});
