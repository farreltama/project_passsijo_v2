import { useId, useLayoutEffect, useRef } from 'react';
import { Button } from '../components/index.js';
import { useLanguage, useT } from '../i18n/index.js';
import { noticeMessage } from '../utils/sessionNotice.js';
import { SHELL_MESSAGES } from './layouts/messages.js';
import { StandaloneScreen } from './StandaloneScreen.jsx';


export function SessionEndedScreen({ notice, remembersPage, onConfirm }) {
  const id = useId();
  const t = useT(SHELL_MESSAGES);
  const language = useLanguage();
  const action = useRef(null);

  useLayoutEffect(() => {
    action.current?.focus();
  }, []);

  // The dialog has one interactive element, so both tab directions return focus to the action.
  const handleKey = (event) => {
    if (event.key === 'Escape' || event.key === 'Tab') event.preventDefault();
    if (event.key === 'Tab') action.current?.focus();
  };

  const hasSpecificMessage = ['REFRESH_TOKEN_REUSED', 'REFRESH_LOCK_UNAVAILABLE', 'REFRESH_SIGN_OUT_PENDING'].includes(notice.reason);

  return (
    <StandaloneScreen>
      <div
        data-testid="session-ended-backdrop"
        className="mo-backdrop fixed inset-0 z-50 overflow-y-auto bg-scrim/50 p-4"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) event.preventDefault();
        }}
      >
        <div className="pointer-events-none grid min-h-full place-items-center">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={id + '-title'}
            aria-describedby={id + '-description'}
            onKeyDown={handleKey}
            className="mo-sheet pointer-events-auto flex w-full max-w-col-minor flex-col gap-5 rounded-lg bg-panel p-6 shadow-overlay sm:p-8"
          >
            <h1 id={id + '-title'} className="text-section text-ink">{t('ended.title')}</h1>
            <p id={id + '-description'} className="text-body text-ink-2">
              {hasSpecificMessage ? noticeMessage(notice, language) : t('ended.text')}
            </p>
            <Button ref={action} fullWidth onClick={onConfirm}>{t('ended.login')}</Button>
            {remembersPage && (
              <p className="text-caption text-ink-3">{t('ended.back')}</p>
            )}
          </section>
        </div>
      </div>
    </StandaloneScreen>
  );
}
