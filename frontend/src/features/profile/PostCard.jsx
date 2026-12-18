import { useContext } from 'react';
import { Icon, StatusBadge, Timestamp } from '../../components/index.js';
import { cx } from '../../utils/cx.js';
import { REACTIONS } from '../../utils/profileContract.js';
import { PostOptions } from './PostOptions.jsx';
import { PostPicture } from './PostPicture.jsx';
import { ProfileAvatar } from './ProfileAvatar.jsx';
import { ProfileLink, TEXT_LINK } from './ProfileLink.jsx';
import { editPostPath, PostOpenerContext, postPath, profilePath } from './profileLinks.js';
import { BADGE_WORDS, canEdit, describeStatus, formatCount, REACTION_WORDS, RESEARCH_WORDS, STATUS_WORDS } from './profileModel.js';

/** The parts of a post that stand apart from its text, so a claim, its evidence and the interest of the writer are never mixed up (FE guide §16). */
const SECTIONS = [['thesis', 'Tesis'], ['evidenceText', 'Bukti'], ['riskStatement', 'Risiko'], ['investmentHorizon', 'Jangka waktu'], ['conflictDisclosure', 'Kepentingan penulis']];

/** A longer text than this is cut in the feed; the whole of it is on the page of the post. */
const LONG_TEXT = 600;

/** The icon of each reaction: outlined, and filled while it is mine; and the colour of the round mark that stands for it in the count of reactions. */
const REACTION_ICONS = { LIKE: 'thumb-up', USEFUL: 'lightbulb' };
const REACTION_MARKS = { LIKE: 'bg-primary', USEFUL: 'bg-orange-strong' };

/** The space at the sides of a post: only its picture goes from edge to edge. */
export const POST_PAD = 'px-4 sm:px-6';
const CHIP = 'inline-flex min-h-6 items-center rounded-pill px-3 py-1 text-label';

/** The "…" list of a post: Edit when it is mine (from a list: its form in a popup, or a link to its page where the page has no popups; on its own page: the form there), Laporkan when it is someone else's. */
function Options({ post, inList, onEdit, onReport, opener }) {
  const label = `${post.parentPostId === null ? 'postingan' : 'balasan'} nomor ${post.postId}`;
  let edit = null;
  if (canEdit(post) && inList && opener) edit = { onClick: () => opener.edit(post) };
  else if (canEdit(post) && inList) edit = { to: editPostPath(post.postId) };
  else if (canEdit(post) && onEdit) edit = { onClick: () => onEdit(post) };
  return <PostOptions label={label} edit={edit} onReport={post.isMine ? null : () => onReport(post)} />;
}

/** When it was posted, and what became of it: small, so the text of the post reads first. */
function Meta({ post }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-caption text-ink-2">
      {post.publishedAt ? <Timestamp value={post.publishedAt} /> : null}
      {post.edited ? <span><span aria-hidden="true">· </span>Diedit</span> : null}
      {STATUS_WORDS[post.status] ? <StatusBadge tone="menunggu">{STATUS_WORDS[post.status]}</StatusBadge> : null}
      {post.sponsored ? <StatusBadge tone="menunggu">{post.sponsorName ? `Disponsori oleh ${post.sponsorName}` : 'Bersponsor'}</StatusBadge> : null}
    </p>
  );
}

/** The name of the writer, as a link to their profile: 44 px high for a finger, without pushing the lines around it apart (negative margin). */
function AuthorName({ post, className }) {
  return (
    <ProfileLink to={profilePath(post.authorHandle)} className={cx('focus-ring inline-flex min-w-0 items-center rounded-sm font-bold text-ink hover:underline', className)}>
      <span className="min-w-0 break-words">{post.authorName}</span>
    </ProfileLink>
  );
}

/** The marks of the reactions a post has and their total ("Anda dan 95 lainnya" once one is mine); each count in words for assistive technology. */
function ReactionCount({ post, small = false }) {
  const total = REACTIONS.reduce((sum, type) => sum + post.reactions[type], 0);
  if (total === 0) return null;
  const given = REACTIONS.filter((type) => post.reactions[type] > 0);
  let words = formatCount(total);
  if (post.myReaction) words = total > 1 ? `Anda dan ${formatCount(total - 1)} lainnya` : 'Anda';
  return (
    <p className={cx('flex min-w-0 items-center gap-1.5 text-ink-2', small ? 'text-caption' : 'text-label')}>
      <span aria-hidden="true" className="flex shrink-0">
        {given.map((type, index) => (
          <span key={type} className={cx('inline-flex items-center justify-center rounded-pill text-panel ring-2 ring-panel', small ? 'size-4' : 'size-5', REACTION_MARKS[type], index > 0 && '-ml-1')}>
            <Icon name={`${REACTION_ICONS[type]}-fill`} size={small ? 10 : 12} />
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="min-w-0 truncate">{words}</span>
      <span className="sr-only">{REACTIONS.map((type) => `${formatCount(post.reactions[type])} ${REACTION_WORDS[type].toLowerCase()}`).join(', ')}</span>
    </p>
  );
}

/**
 * One reaction as an action, outlined or filled while it is mine; its name for assistive technology says the word and the count ("Suka 96").
 * Under a post it is a wide button with its word, the count in the line above; under a reply (`compact`) a round icon button, its word shown on hover and focus.
 */
function Reaction({ type, post, pending, onReact, compact = false }) {
  const mine = post.myReaction === type;
  const icon = <span className="mo-icon"><Icon name={mine ? `${REACTION_ICONS[type]}-fill` : REACTION_ICONS[type]} size={compact ? 18 : 20} /></span>;
  return (
    <button
      type="button"
      aria-pressed={mine}
      aria-busy={pending ? 'true' : undefined}
      data-tip={compact ? REACTION_WORDS[type] : undefined}
      onClick={() => onReact(post, mine ? null : type)}
      className={cx(
        'mo-control mo-tint focus-ring inline-flex min-h-11 items-center justify-center',
        compact ? 'mo-tip size-11 rounded-pill hover:bg-bg' : 'min-w-0 flex-1 rounded-md px-2 text-label font-bold hover:bg-bg',
        mine ? 'text-primary-ink' : 'text-ink-2 hover:text-ink',
      )}
    >
      <span className="mo-face">
        {icon}
        <span className={compact ? 'sr-only' : undefined}>{REACTION_WORDS[type]}</span>{' '}
        <span className="sr-only">{formatCount(post.reactions[type])}</span>
      </span>
    </button>
  );
}

const SMALL_ACTION = 'mo-tint focus-ring inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm px-2 text-caption font-bold text-ink-2 hover:text-ink';

/**
 * A reply, as a comment under its post: the writer's picture; the name and the time on one line; the text; then a line of small actions (the reactions as icons, Edit or Laporkan) that ends with the count of reactions.
 */
function ReplyCard({ post, pending, message, onReact, onReport, onEdit }) {
  const titleId = `postingan-${post.postId}`;
  const react = post.status === 'PUBLISHED' ? onReact : null;
  const statusNote = describeStatus(post);
  return (
    <article aria-labelledby={titleId} className="flex min-w-0 gap-3">
      <ProfileAvatar name={post.authorName} size="post" />
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="flex min-w-0 flex-wrap items-center gap-x-1.5">
          <AuthorName post={post} className="-my-[11px] min-h-11 text-body" />
          {post.publishedAt ? <span className="text-caption text-ink-2"><span aria-hidden="true">· </span><Timestamp value={post.publishedAt} /></span> : null}
          {post.edited ? <span className="text-caption text-ink-2"><span aria-hidden="true">· </span>Diedit</span> : null}
          {BADGE_WORDS[post.authorBadge] ? <StatusBadge tone="aktif">{BADGE_WORDS[post.authorBadge]}</StatusBadge> : null}
          {STATUS_WORDS[post.status] ? <StatusBadge tone="menunggu">{STATUS_WORDS[post.status]}</StatusBadge> : null}
        </p>
        <h3 id={titleId} className="sr-only">Balasan nomor {post.postId}</h3>
        <p className="mt-1 whitespace-pre-line break-words text-post text-ink">{post.body}</p>
        {post.conflictDisclosure ? <p className="mt-1 whitespace-pre-line break-words text-caption text-ink-2">Kepentingan penulis: {post.conflictDisclosure}</p> : null}
        {statusNote ? <p className="mt-2 whitespace-pre-line break-words rounded-md bg-warning-soft px-4 py-3 text-label text-warning">{statusNote}</p> : null}
        <div className="-ml-3 flex flex-wrap items-center gap-x-1">
          {react ? (
            <div role="group" aria-label="Reaksi" className="flex items-center">
              {REACTIONS.map((type) => <Reaction key={type} compact type={type} post={post} pending={pending} onReact={react} />)}
            </div>
          ) : null}
          {canEdit(post) && onEdit ? <button type="button" onClick={() => onEdit(post)} className={SMALL_ACTION}><span>Edit</span>{' '}<span className="sr-only">balasan nomor {post.postId}</span></button> : null}
          {post.isMine ? null : <button type="button" onClick={() => onReport(post)} className={SMALL_ACTION}><span>Laporkan</span>{' '}<span className="sr-only">balasan nomor {post.postId}</span></button>}
          <span className="ml-2"><ReactionCount post={post} small /></span>
        </div>
        {message ? <p role="alert" className="text-label text-loss">{message}</p> : null}
      </div>
    </article>
  );
}

/**
 * One post, as a card in the shape people know from social feeds: who wrote it and when, with a "…" list of what I may do with it; the text; the picture from edge to edge;
 * how many reacted and replied; then a row of actions of equal width. Every text is the writer's and is drawn as plain text. Sponsorship and the writer's interest are always shown when there are any.
 * A reply in the list under a post is drawn as a comment (ReplyCard).
 *
 * @param {object} props
 * @param {'profile' | 'feed' | 'detail' | 'popup' | 'reply'} [props.variant] in a list (profile, feed) the replies are a button or a link away; on its own page (`detail`) and over its list (`popup`, where Edit is a link to its page) they stand below it; `reply`: a comment under its post
 * @param {object} props.post utils/profileContract.js
 * @param {boolean} props.pending a reaction to this post is on its way
 * @param {string | undefined} props.message why the last reaction failed
 * @param {((post: object, type: string | null) => void) | null} props.onReact null: the viewer can not react (no profile of their own); the numbers stay
 * @param {(post: object) => void} props.onReport
 * @param {((post: object) => void) | null} [props.onEdit] opens the form on this page; without it my own post links to its page with the form open
 */
export function PostCard({ post, variant = 'profile', pending, message, onReact, onReport, onEdit = null }) {
  const opener = useContext(PostOpenerContext);
  if (variant === 'reply') return <ReplyCard post={post} pending={pending} message={message} onReact={onReact} onReport={onReport} onEdit={onEdit} />;
  const titleId = `postingan-${post.postId}`;
  const isReply = post.parentPostId !== null;
  const name = `${isReply ? 'Balasan' : 'Postingan'} nomor ${post.postId}`;
  const inList = variant === 'profile' || variant === 'feed';
  const cut = inList && post.body.length > LONG_TEXT;
  const sections = isReply ? [] : SECTIONS.filter(([key]) => post[key]);
  const Heading = variant === 'detail' ? 'h2' : 'h3';
  const react = post.status === 'PUBLISHED' ? onReact : null;
  const statusNote = describeStatus(post);
  /** In a list, the replies open over the page when the page can do that, else on the page of the post. */
  const toReplies = ({ className, children }) =>
    opener ? <button type="button" aria-haspopup="dialog" onClick={() => opener.open(post)} className={className}>{children}</button> : <ProfileLink to={postPath(post.postId)} className={className}>{children}</ProfileLink>;
  return (
    <article aria-labelledby={titleId} className={cx('min-w-0', inList && 'mo-post overflow-hidden rounded-card bg-panel')}>
      <header className={cx('flex min-w-0 items-start gap-3 pt-4', POST_PAD)}>
        <ProfileAvatar name={post.authorName} size="post" />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2">
            <AuthorName post={post} className="-my-[11px] min-h-11 text-body" />
            <span className="break-all text-caption text-ink-2">@{post.authorHandle}</span>
            {BADGE_WORDS[post.authorBadge] ? <StatusBadge tone="aktif">{BADGE_WORDS[post.authorBadge]}</StatusBadge> : null}
          </div>
          <Meta post={post} />
        </div>
        <Options post={post} inList={inList || variant === 'popup'} onEdit={onEdit} onReport={onReport} opener={opener} />
      </header>

      <div className={cx('pb-3', POST_PAD)}>
        <Heading id={titleId} className={post.title ? 'mt-3 break-words text-section text-ink' : 'sr-only'}>{post.title ?? name}</Heading>
        <p className={cx('mt-2 whitespace-pre-line break-words text-post text-ink', cut && 'line-clamp-8')}>{post.body}</p>
        {cut ? toReplies({ className: TEXT_LINK, children: 'Baca selengkapnya' }) : null}
        {statusNote ? <p className="mt-3 whitespace-pre-line break-words rounded-md bg-warning-soft px-4 py-3 text-label text-warning">{statusNote}</p> : null}

        {sections.length > 0 ? (
          <dl className="mt-4 flex flex-col gap-3 rounded-md border-l-4 border-primary bg-bg p-4">
            {sections.map(([key, label]) => (
              <div key={key}>
                <dt className="text-label font-bold text-ink">{label}</dt>
                <dd className="whitespace-pre-line break-words text-body text-ink-2">{post[key]}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {post.researchLinks.length > 0 ? (
          <ul className="mt-3 flex flex-col">
            {post.researchLinks.map((link, index) => (
              <li key={index} className="flex flex-wrap items-center gap-x-1 text-label text-ink-2">
                <span>{RESEARCH_WORDS[link.relationship]}:</span>
                {link.documentId ? <ProfileLink to={`/app/research/${link.documentId}`} className={TEXT_LINK}>{link.title}</ProfileLink> : <span className="inline-flex min-h-11 items-center">tidak lagi tersedia</span>}
              </li>
            ))}
          </ul>
        ) : null}

        {post.symbols.length + post.topics.length + post.attachmentCount > 0 ? (
          <ul aria-label="Saham, topik, dan lampiran" className="mt-3 flex flex-wrap gap-2">
            {post.symbols.map((symbol) => <li key={symbol} className={cx(CHIP, 'bg-primary-soft font-bold text-primary-ink')}>{symbol}</li>)}
            {post.topics.map((topic) => <li key={topic.slug} className={cx(CHIP, 'bg-pillar-connect text-ink')}>{topic.name}</li>)}
            {post.attachmentCount > 0 ? <li className={cx(CHIP, 'bg-bg text-ink-2')}>{post.attachmentCount} lampiran</li> : null}
          </ul>
        ) : null}
      </div>

      {isReply ? null : <PostPicture post={post} />}

      <div className={cx('flex min-h-11 items-center justify-between gap-3 py-1', POST_PAD)}>
        <ReactionCount post={post} />
        {inList ? (
          toReplies({
            className: 'mo-link focus-ring ml-auto inline-flex min-h-11 shrink-0 items-center rounded-sm text-label text-ink-2 hover:text-ink hover:underline',
            children: <>{formatCount(post.replyCount)} balasan</>,
          })
        ) : (
          <span className="ml-auto shrink-0 text-label text-ink-2">{formatCount(post.replyCount)} balasan</span>
        )}
      </div>

      {react || inList ? (
        <div className={cx('pb-1', POST_PAD)}>
          <div className="flex items-stretch gap-1 border-t border-line py-1">
            {react ? (
              <div role="group" aria-label="Reaksi" className="flex min-w-0 flex-[2] gap-1">
                {REACTIONS.map((type) => <Reaction key={type} type={type} post={post} pending={pending} onReact={react} />)}
              </div>
            ) : null}
            {inList ? (
              toReplies({
                className: 'mo-link mo-tint focus-ring inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-md px-2 text-label font-bold text-ink-2 hover:bg-bg hover:text-ink',
                children: (
                  <>
                    <span className="mo-icon"><Icon name="chat-bubble" size={20} /></span>
                    <span>Balas</span>{' '}<span className="sr-only">{name.toLowerCase()}</span>
                  </>
                ),
              })
            ) : null}
          </div>
        </div>
      ) : null}
      {message ? <p role="alert" className={cx('pb-3 text-label text-loss', POST_PAD)}>{message}</p> : null}
    </article>
  );
}
