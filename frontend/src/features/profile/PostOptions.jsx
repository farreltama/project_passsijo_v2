import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../components/index.js';
import { useT } from '../../i18n/index.js';
import { POST_MESSAGES } from './postMessages.js';
import { ProfileLink } from './ProfileLink.jsx';

const ITEM = 'mo-tint focus-ring flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-body text-ink hover:bg-bg';

/**
 * The "…" button in the head of a post, and the short list it opens: Edit (my own post) and Laporkan (someone else's).
 * Choosing an item puts the focus back on "…" first, so a dialog it opens returns the focus there when it closes.
 * Disclosure pattern, as the account menu (app/layouts/AccountMenu.jsx): a button with aria-expanded; Escape closes it and puts the focus back on the button, a click outside closes it,
 * choosing an item closes it. Each item says in words which post it is about, so a list of posts never has two items with the same name.
 *
 * @param {object} props
 * @param {string} props.label the post in words, e.g. "postingan nomor 203" ("post number 203"): its first word is the noun the items say
 * @param {{ to?: string, onClick?: () => void } | null} props.edit
 * @param {(() => void) | null} props.onReport
 */
export function PostOptions({ label, edit, onReport }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  const listId = useId();
  const t = useT(POST_MESSAGES);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (box.current && !box.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!edit && !onReport) return null;
  const [noun, ...rest] = label.split(' ');
  const close = () => setOpen(false);
  return (
    <div ref={box} className="relative -mr-2 -mt-1 shrink-0">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        data-tip={t('options')}
        onClick={() => setOpen((value) => !value)}
        className="mo-control mo-tint mo-tip mo-tip-end focus-ring inline-flex size-11 items-center justify-center rounded-pill text-ink-2 hover:bg-bg hover:text-ink aria-expanded:bg-bg aria-expanded:text-ink"
      >
        <span className="mo-face">
          <span className="mo-icon"><Icon name="more-horiz" size={24} /></span>
        </span>
        <span className="sr-only">{t('optionsFor', { label })}</span>
      </button>
      {open ? (
        <ul id={listId} className="mo-enter absolute right-0 top-full z-20 mt-1 w-60 rounded-lg border border-line bg-panel p-2 shadow-overlay">
          {edit ? (
            <li>
              {edit.to ? (
                <ProfileLink to={edit.to} onClick={close} className={ITEM}>
                  <Icon name="edit" size={20} />
                  <span>{t('editNoun', { noun })}</span>{' '}<span className="sr-only">{rest.join(' ')}</span>
                </ProfileLink>
              ) : (
                <button type="button" onClick={() => { button.current?.focus(); close(); edit.onClick(); }} className={ITEM}>
                  <Icon name="edit" size={20} />
                  <span>{t('editNoun', { noun })}</span>{' '}<span className="sr-only">{rest.join(' ')}</span>
                </button>
              )}
            </li>
          ) : null}
          {onReport ? (
            <li>
              <button type="button" onClick={() => { button.current?.focus(); close(); onReport(); }} className={ITEM}>
                <Icon name="flag" size={20} />
                <span>{t('reportNoun', { noun })}</span>{' '}<span className="sr-only">{rest.join(' ')}</span>
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
