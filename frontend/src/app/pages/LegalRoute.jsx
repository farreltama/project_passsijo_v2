import { Link } from 'react-router';
import { getLegalContent } from '../../features/legal/legalContent.js';
import { LegalPage } from '../../features/legal/LegalPage.jsx';
import { useLanguage } from '../../i18n/index.js';

const RouterLink = ({ to, className, children }) => <Link to={to} className={className}>{children}</Link>;

/** Route element of /terms and /privacy, open to anyone: the registration form links to them. */
export function LegalRoute({ name }) {
  return <LegalPage name={name} content={getLegalContent(name, useLanguage())} Link={RouterLink} />;
}
