import { useT } from '../../i18n/index.js';
import { SHELL_MESSAGES } from '../layouts/messages.js';

/**
 * A page whose feature is built in a later batch. It says so plainly and offers nothing to do.
 * @param {object} props
 * @param {string} [props.title] page heading, already in the language of the screen; or
 * @param {string} [props.titleKey] its word in SHELL_MESSAGES (layouts/messages.js)
 * @param {string} [props.description] or
 * @param {string} [props.descriptionKey]
 * @param {React.ReactNode} [props.children] extra, information-only content (for example a ComingSoon card)
 */
export function PlaceholderPage({ title, titleKey, description, descriptionKey = 'placeholder.preparing', children }) {
  const t = useT(SHELL_MESSAGES);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-page font-bold text-ink">{title ?? t(titleKey)}</h1>
        <p className="mt-1 text-body text-ink-2">{description ?? t(descriptionKey)}</p>
      </div>
      {children}
    </div>
  );
}
