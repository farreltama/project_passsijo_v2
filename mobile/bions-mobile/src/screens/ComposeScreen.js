import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Icon from '../components/atoms/Icon';
import Input from '../components/atoms/Input';
import SymbolChip from '../components/atoms/SymbolChip';
import TextArea from '../components/atoms/TextArea';
import AppHeader from '../components/molecules/AppHeader';
import Notice from '../components/molecules/Notice';
import Screen from '../components/molecules/Screen';
import StockPickerSheet from '../components/molecules/StockPickerSheet';
import { createPost, createReply } from '../services/communityService';
import { useCommunityStore } from '../store/useCommunityStore';
import { colors, minTouchSize, space } from '../theme';
import { checkCompose, countChars, MAX_SYMBOLS, POST_MAX_CHARS } from '../utils/community';
import { errorMessage, isUncertainSend } from '../utils/errors';
import { texts } from '../utils/texts';

/**
 * Tulis postingan (frame C4) atau balasan (frame C2b). Params: { mode: 'post'|'reply', postId? }.
 *
 * - Batas 1.000 karakter dengan penghitung; pengungkapan kepentingan wajib (PostRequest.conflictDisclosure).
 * - POST tanpa Idempotency-Key: satu ketukan = satu kiriman, tanpa kirim ulang otomatis. Bila jawaban tidak
 *   datang, draf disimpan dan pengguna diminta memeriksa feed/balasan dulu.
 * - Menutup dengan draf berisi meminta konfirmasi (beforeRemove).
 *
 * @returns {JSX.Element}
 */
export default function ComposeScreen({ navigation, route }) {
  const isReply = route.params?.mode === 'reply';
  const postId = route.params?.postId;
  const addHeldPost = useCommunityStore((s) => s.addHeldPost);
  const [body, setBody] = useState('');
  const [disclosure, setDisclosure] = useState('');
  const [symbols, setSymbols] = useState([]);
  const [isPicking, setPicking] = useState(false);
  const [issues, setIssues] = useState({});
  const [isSending, setSending] = useState(false);
  const [failure, setFailure] = useState(null);
  const lock = useRef(false);
  const sent = useRef(false);
  const dirty = body.trim() !== '' || disclosure.trim() !== '' || symbols.length > 0;

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (sent.current || !dirty) return;
        event.preventDefault();
        if (lock.current) return;
        Alert.alert(texts.composeDiscardTitle, texts.composeDiscardBody, [
          { text: texts.composeKeep, style: 'cancel' },
          { text: texts.composeDiscard, style: 'destructive', onPress: () => navigation.dispatch(event.data.action) },
        ]);
      }),
    [navigation, dirty],
  );

  async function send() {
    if (lock.current) return;
    const found = checkCompose({ body, disclosure });
    setIssues(found);
    if (Object.keys(found).length) return;
    lock.current = true;
    setSending(true);
    setFailure(null);
    const content = { body: body.trim(), conflictDisclosure: disclosure.trim() };
    try {
      if (isReply) {
        const reply = await createReply(postId, content);
        sent.current = true;
        const toast = reply.status === 'PUBLISHED' ? texts.replySent : texts.replySentInReview;
        navigation.popTo('PostDetail', { postId, toast });
      } else {
        const post = await createPost({ ...content, symbols });
        sent.current = true;
        if (post.status !== 'PUBLISHED') addHeldPost(post.postId);
        const toast = post.status === 'PUBLISHED' ? texts.postSent : texts.postSentInReview;
        navigation.popTo('Main', { screen: 'Community', params: { scope: 'all', page: 1, toast } });
      }
    } catch (error) {
      setFailure(error);
    } finally {
      lock.current = false;
      setSending(false);
    }
  }

  const uncertain = failure && isUncertainSend(failure);
  const checkTarget = () => {
    sent.current = true;
    if (isReply) navigation.popTo('PostDetail', { postId });
    else navigation.popTo('Main', { screen: 'Community', params: { scope: 'all', page: 1 } });
  };
  const length = countChars(body.trim());

  return (
    <Screen
      header={
        <AppHeader
          title={isReply ? texts.composeNewReply : texts.composeNewPost}
          onBack={() => navigation.goBack()}
          backIcon="x"
          backLabel={texts.composeClose}
          rightAction={{
            text: isSending ? texts.composeSending : isReply ? texts.composeSendReply : texts.composePost,
            label: isReply ? texts.composeSendReply : texts.composePost,
            onPress: send,
            disabled: isSending || length === 0,
            primary: true,
          }}
        />
      }
      contentTop={space.s16}
    >
      {failure ? (
        uncertain ? (
          <Notice
            kind="warning"
            title={texts.composeUncertainTitle}
            body={texts.composeUncertainBody}
            action={{ label: texts.composeCheckFeed, onPress: checkTarget }}
          />
        ) : (
          <Notice kind="error" title={texts.postActionFailed} body={errorMessage(failure)} />
        )
      ) : null}
      <TextArea
        label={isReply ? texts.composeReplyLabel : texts.composeBodyLabel}
        value={body}
        onChangeText={setBody}
        placeholder={isReply ? texts.composeReplyPlaceholder : texts.composeBodyPlaceholder}
        error={issues.body}
        editable={!isSending}
        autoFocus
      />
      <View style={styles.meta}>
        {isReply ? (
          <View />
        ) : (
          <Pressable
            onPress={() => setPicking(true)}
            disabled={isSending}
            accessibilityRole="button"
            accessibilityLabel={texts.composeLinkStock}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Icon name="chart-line-up" size={20} color={colors.link} />
            <AppText variant="small" color={colors.link}>
              {texts.composeLinkStock}
            </AppText>
          </Pressable>
        )}
        <AppText variant="caption" color={length > POST_MAX_CHARS ? colors.loss : colors.textSubtle}>
          {texts.composeCounter(length, POST_MAX_CHARS)}
        </AppText>
      </View>
      {symbols.length ? (
        <View style={styles.chips}>
          {symbols.map((symbol) => (
            <SymbolChip
              key={symbol}
              symbol={symbol}
              onRemove={() => setSymbols((list) => list.filter((item) => item !== symbol))}
              accessibilityLabel={texts.composeRemoveStock(symbol)}
            />
          ))}
        </View>
      ) : null}
      <Input
        label={texts.composeDisclosureLabel}
        value={disclosure}
        onChangeText={setDisclosure}
        placeholder={texts.composeDisclosurePlaceholder}
        editable={!isSending}
        error={issues.disclosure}
      />
      <AppText variant="caption" color={colors.textSubtle}>
        {texts.composeDisclosureHelp}
      </AppText>
      <AppText variant="caption" color={colors.textSubtle}>
        {texts.composeReviewNote}
      </AppText>
      <StockPickerSheet
        visible={isPicking}
        selected={symbols}
        max={MAX_SYMBOLS}
        onChange={setSymbols}
        onClose={() => setPicking(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -space.s8,
  },
  link: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
  },
  pressed: {
    opacity: 0.6,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s8,
  },
});
