import { Button, EmptyState, FormField } from '../../components/index.js';
import { useLanguage, useT } from '../../i18n/index.js';
import { ProfileLink, PILL_LINK } from '../profile/ProfileLink.jsx';
import { MY_PROFILE_PATH } from '../profile/profileLinks.js';
import { formatCount } from '../profile/profileModel.js';
import { TextArea } from '../profile/TextArea.jsx';
import { POST_LIMITS } from '../../utils/postContract.js';
import { COMMUNITY_MESSAGES } from './messages.js';

/** White card of the community screens, as on the profile pages. */
export const CARD = 'min-w-0 rounded-card bg-panel p-5 shadow-card sm:p-8';

/** The main text, with how much of it is used. `compact`: the post box of the feed, whose label is read out but not shown; `closed`: that box before it is used, one rounded line. */
export function BodyField({ draft, label, placeholder, rows, onFocus, compact = false, closed = false }) {
  const t = useT(COMMUNITY_MESSAGES);
  const language = useLanguage();
  const { max } = POST_LIMITS.body;
  return (
    <FormField label={label} required hideLabel={compact} error={draft.problems.body} hint={closed ? undefined : t('chars', { count: formatCount(draft.input.body.length, language), max: formatCount(max, language) })}>
      {(control) => <TextArea {...control} shape={closed ? 'pill' : 'box'} name="body" rows={rows} placeholder={placeholder} value={draft.input.body} onFocus={onFocus} onChange={(event) => draft.change('body', event.target.value)} />}
    </FormField>
  );
}

/** The interest of the writer. The contract asks for it with every post and every reply, so a reader can weigh what is said. */
export function DisclosureField({ draft }) {
  const t = useT(COMMUNITY_MESSAGES);
  return (
    <FormField label={t('disclosure.label')} required error={draft.problems.conflictDisclosure} hint={t('disclosure.hint')}>
      {(control) => <TextArea {...control} name="conflictDisclosure" rows={2} value={draft.input.conflictDisclosure} onChange={(event) => draft.change('conflictDisclosure', event.target.value)} />}
    </FormField>
  );
}

/** What is wrong with the whole form, and the choice when the text was changed somewhere else meanwhile: nothing is overwritten unless the customer says so. `kind`: 'post' or 'reply'. */
export function DraftProblems({ draft, kind, saving }) {
  const t = useT(COMMUNITY_MESSAGES);
  const { conflict, problems } = draft;
  return (
    <>
      {problems.form ? <p role="alert" className="text-label text-loss">{problems.form}</p> : null}
      {conflict ? (
        <div role="alert" className="flex flex-col gap-3 rounded-md bg-warning-soft px-4 py-3 text-label text-warning">
          {conflict.latest ? (
            <>
              <p>{t(`conflict.latest.${kind}`)}</p>
              <p className="max-h-60 overflow-y-auto whitespace-pre-line break-words rounded-md bg-panel px-4 py-3 text-body text-ink">{conflict.latest.body}</p>
              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" onClick={draft.takeLatest} disabled={saving}>{t('conflict.takeLatest')}</Button>
                <Button variant="secondary" onClick={draft.keepMine} loading={saving} loadingLabel={t('saving')}>{t('conflict.keepMine')}</Button>
              </div>
            </>
          ) : (
            <p>{t(`conflict.lost.${kind}`)}</p>
          )}
        </div>
      ) : null}
    </>
  );
}

/** In the place of a form: nobody writes without a community profile. `what` is what the profile is for: 'write' (a post) or 'reply'. */
export function ProfileNeeded({ what }) {
  const t = useT(COMMUNITY_MESSAGES);
  return (
    <EmptyState
      embedded
      title={t(`profileNeeded.${what}`)}
      description={t('profileNeeded.text')}
      action={<ProfileLink to={MY_PROFILE_PATH} className={PILL_LINK}><span className="mo-face">{t('profileNeeded.action')}</span></ProfileLink>}
    />
  );
}
