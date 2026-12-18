import { Icon, StatusBadge, Timestamp } from '../../components/index.js';
import { cx } from '../../utils/cx.js';
import { REACTIONS } from '../../utils/profileContract.js';
import { PostPicture } from './PostPicture.jsx';
import { ProfileAvatar } from './ProfileAvatar.jsx';
import { ProfileLink, TEXT_LINK } from './ProfileLink.jsx';
import { editPostPath, postPath, profilePath } from './profileLinks.js';
import { BADGE_WORDS, canEdit, describeStatus, formatCount, REACTION_WORDS, RESEARCH_WORDS, STATUS_WORDS } from './profileModel.js';

/** The parts of a post that stand apart from its text, so a claim, its evidence and the interest of the writer are never mixed up (FE guide §16). */
const SECTIONS = [['thesis', 'Tesis'], ['evidenceText', 'Bukti'], ['riskStatement', 'Risiko'], ['investmentHorizon', 'Jangka waktu'], ['conflictDisclosure', 'Kepentingan penulis']];

/** A longer text than this is cut in the feed; the whole of it is on the page of the post. */
const LONG_TEXT = 600;

/** The icon of each reaction: outlined, and filled while it is mine. */
const REACTION_ICONS = { LIKE: 'thumb-up', USEFUL: 'lightbulb' };

const CHIP = 'inline-flex min-h-6 items-center rounded-pill px-3 py-1 text-label';
/** A round icon button (Edit, Laporkan): 44 px, its name for assistive technology in sr-only text, a short name above it for the eye. */
const ICON_BUTTON = 'mo-control mo-tint mo-tip mo-tip-end focus-ring inline-flex size-11 shrink-0 items-center justify-center rounded-pill text-ink-2 hover:bg-bg hover:text-ink';

/** The face of an icon button: the icon moves a little on hover (A13), the whole face answers a press (A02). */
function IconFace({ name, children }) {
  return (
    <span className="mo-face">
      <span className="mo-icon"><Icon name={name} size={20} /></span>
      {children}
    </span>
  );
}

function Reaction({ type, post, pending, onReact }) {
  const mine = post.myReaction === type;
  const word = REACTION_WORDS[type];
  const icon = mine ? `${REACTION_ICONS[type]}-fill` : REACTION_ICONS[type];
  const count = <span className="font-bold tabular-nums">{formatCount(post.reactions[type])}</span>;
  if (!onReact) {
    return (
      <span className="inline-flex min-h-11 items-center gap-1.5 px-2 text-label text-ink-2">
        <Icon name={icon} size={20} />
        <span className="sr-only">{word}</span>{' '}
        {count}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={mine}
      aria-busy={pending ? 'true' : undefined}
      data-tip={word}
      onClick={() => onReact(post, mine ? null : type)}
      className={cx(
        'mo-control mo-tint mo-tip focus-ring inline-flex min-h-11 min-w-11 items-center justify-center rounded-pill border px-3 text-label',
        mine ? 'border-primary bg-primary-soft text-primary-ink' : 'border-transparent bg-bg text-ink hover:bg-primary-soft',
      )}
    >
      <IconFace name={icon}>
        <span className="sr-only">{word}</span>{' '}
        {count}
      </IconFace>
    </button>
  );
}

/** When it was posted, and what became of it: small, so the text of the post reads first. */
function Meta({ post }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-2">
      {post.publishedAt ? <Timestamp value={post.publishedAt} /> : null}
      {post.edited ? <span><span aria-hidden="true">· </span>Diedit</span> : null}
      {STATUS_WORDS[post.status] ? <StatusBadge tone="menunggu">{STATUS_WORDS[post.status]}</StatusBadge> : null}
      {post.sponsored ? <StatusBadge tone="menunggu">{post.sponsorName ? `Disponsori oleh ${post.sponsorName}` : 'Bersponsor'}</StatusBadge> : null}
    </p>
  );
}

function Author({ post }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <ProfileAvatar name={post.authorName} size="post" />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2">
          <ProfileLink to={profilePath(post.authorHandle)} className="focus-ring inline-flex min-h-11 min-w-0 items-center rounded-sm text-body font-bold text-ink hover:underline">
            <span className="min-w-0 break-words">{post.authorName}</span>
          </ProfileLink>
          <span className="break-all text-caption text-ink-2">@{post.authorHandle}</span>
          {BADGE_WORDS[post.authorBadge] ? <StatusBadge tone="aktif">{BADGE_WORDS[post.authorBadge]}</StatusBadge> : null}
        </div>
        <Meta post={post} />
      </div>
    </div>
  );
}

/**
 * One post or reply, as a card of its own. Every text is the writer's and is drawn as plain text. Sponsorship and the writer's interest are always shown when there are any.
 * The text of the post is set larger than what is said about it (when, by whom, what became of it), so it reads first; the actions are icon buttons with their names in words for assistive technology.
 *
 * @param {object} props
 * @param {'profile' | 'feed' | 'detail' | 'reply'} [props.variant] where it stands: on a profile the writer is known, on its own page (`detail`) and in the list of replies there is no link to the replies
 * @param {object} props.post utils/profileContract.js
 * @param {boolean} props.pending a reaction to this post is on its way
 * @param {string | undefined} props.message why the last reaction failed
 * @param {((post: object, type: string | null) => void) | null} props.onReact null: the viewer can not react (no profile of their own); the numbers stay
 * @param {(post: object) => void} props.onReport
 * @param {((post: object) => void) | null} [props.onEdit] opens the form on this page; without it my own post links to its page with the form open
 */
export function PostCard({ post, variant = 'profile', pending, message, onReact, onReport, onEdit = null }) {
  const titleId = `postingan-${post.postId}`;
  const isReply = post.parentPostId !== null;
  const noun = isReply ? 'balasan' : 'postingan';
  const name = `${isReply ? 'Balasan' : 'Postingan'} nomor ${post.postId}`;
  const inList = variant === 'profile' || variant === 'feed';
  const cut = inList && post.body.length > LONG_TEXT;
  const sections = isReply ? [] : SECTIONS.filter(([key]) => post[key]);
  const Heading = variant === 'detail' ? 'h2' : 'h3';
  const react = post.status === 'PUBLISHED' ? onReact : null;
  const statusNote = describeStatus(post);
  return (
    <article aria-labelledby={titleId} className={cx('min-w-0', variant !== 'detail' && 'mo-post rounded-lg bg-panel p-4 sm:p-6')}>
      {variant === 'profile' ? <Meta post={post} /> : <Author post={post} />}
      <Heading id={titleId} className={post.title ? 'mt-3 break-words text-post-title font-bold text-ink' : 'sr-only'}>{post.title ?? name}</Heading>
      <p className={cx('mt-2 max-w-col-major whitespace-pre-line break-words text-post text-ink', cut && 'line-clamp-8')}>{post.body}</p>
      {cut ? <ProfileLink to={postPath(post.postId)} className={TEXT_LINK}>Baca selengkapnya</ProfileLink> : null}
      {isReply ? null : <PostPicture post={post} />}
      {statusNote ? <p className="mt-3 max-w-col-major whitespace-pre-line break-words rounded-md bg-warning-soft px-4 py-3 text-label text-warning">{statusNote}</p> : null}
      {isReply && post.conflictDisclosure ? <p className="mt-2 max-w-col-major whitespace-pre-line break-words text-label text-ink-2">Kepentingan penulis: {post.conflictDisclosure}</p> : null}

      {sections.length > 0 ? (
        <dl className="mt-4 flex max-w-col-major flex-col gap-3 rounded-md border-l-4 border-primary bg-bg p-4">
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
        <ul aria-label="Saham, topik, dan lampiran" className="mt-4 flex flex-wrap gap-2">
          {post.symbols.map((symbol) => <li key={symbol} className={cx(CHIP, 'bg-primary-soft font-bold text-primary-ink')}>{symbol}</li>)}
          {post.topics.map((topic) => <li key={topic.slug} className={cx(CHIP, 'bg-pillar-connect text-ink')}>{topic.name}</li>)}
          {post.attachmentCount > 0 ? <li className={cx(CHIP, 'bg-bg text-ink-2')}>{post.attachmentCount} lampiran</li> : null}
        </ul>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <div role="group" aria-label="Reaksi" className="flex flex-wrap items-center gap-2">
          {REACTIONS.map((type) => <Reaction key={type} type={type} post={post} pending={pending} onReact={react} />)}
        </div>
        {inList ? (
          <ProfileLink to={postPath(post.postId)} className="mo-link mo-tint focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-label text-ink hover:bg-bg">
            <span className="mo-icon"><Icon name="chat-bubble" size={20} /></span>
            <span className="font-bold tabular-nums">{formatCount(post.replyCount)}</span>
            <span className="max-sm:sr-only">balasan</span>
          </ProfileLink>
        ) : null}
        <div className="ml-auto flex items-center gap-1">
          {canEdit(post) && inList ? (
            <ProfileLink to={editPostPath(post.postId)} data-tip="Edit" className={ICON_BUTTON}>
              <IconFace name="edit" />
              <span className="sr-only">Edit postingan nomor {post.postId}</span>
            </ProfileLink>
          ) : null}
          {canEdit(post) && onEdit ? (
            <button type="button" data-tip="Edit" onClick={() => onEdit(post)} className={ICON_BUTTON}>
              <IconFace name="edit" />
              <span className="sr-only">Edit {noun} nomor {post.postId}</span>
            </button>
          ) : null}
          {post.isMine ? null : (
            <button type="button" data-tip="Laporkan" onClick={() => onReport(post)} className={ICON_BUTTON}>
              <IconFace name="flag" />
              <span className="sr-only">Laporkan {noun} nomor {post.postId}</span>
            </button>
          )}
        </div>
      </div>
      {message ? <p role="alert" className="mt-2 text-label text-loss">{message}</p> : null}
    </article>
  );
}
