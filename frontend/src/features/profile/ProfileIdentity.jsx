import { StatusBadge } from '../../components/index.js';
import { cx } from '../../utils/cx.js';
import { badgeWord, dayOf, formatCount } from './profileModel.js';
import { useLanguage, useT } from '../../i18n/index.js';
import { PROFILE_MESSAGES } from './profileMessages.js';


/** Who this is: the name (with its badge in words), the handle, and since when. The page gives the name its `h1`; the card draws it as text. */
export function ProfileIdentity({ profile, as: Name = 'p', nameId, size = 'page' }) {
  const t = useT(PROFILE_MESSAGES);
  const language = useLanguage();
  const badge = badgeWord(profile.badge, language);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Name id={nameId} tabIndex={nameId ? -1 : undefined} className={cx('min-w-0 break-words font-bold text-ink outline-none', size === 'page' ? 'text-page' : 'text-sub')}>{profile.displayName}</Name>
        {badge ? <StatusBadge tone="aktif">{badge}</StatusBadge> : null}
      </div>
      <p className={cx('mt-1 break-words text-ink-2', size === 'page' ? 'text-body' : 'text-label')}>
        <span className="block sm:inline">@{profile.handle}</span>
        <span aria-hidden="true" className="hidden sm:inline">{' · '}</span>
        <span className="block sm:inline">{t('joined', { day: dayOf(profile.joinedAt, language) })}</span>
      </p>
    </div>
  );
}

const STATS = ['followers', 'following', 'posts'];

/** The three public numbers of a profile. */
export function ProfileStats({ stats, size = 'page' }) {
  const t = useT(PROFILE_MESSAGES);
  const language = useLanguage();
  return (
    <dl className={cx('flex flex-wrap', size === 'page' ? 'gap-x-10 gap-y-3' : 'justify-between gap-x-4 gap-y-2')}>
      {STATS.map((key) => (
        <div key={key} className="flex flex-col-reverse">
          <dt className="text-label text-ink-2">{t(`stats.${key}`)}</dt>
          <dd className={cx('font-bold text-ink', size === 'page' ? 'text-section' : 'text-sub')}>{formatCount(stats[key], language)}</dd>
        </div>
      ))}
    </dl>
  );
}
