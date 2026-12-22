import { Link } from 'react-router';
import { HomePage } from '../../features/home/HomePage.jsx';
import { useAuthStore } from '../../stores/useAuthStore.js';

const RouterLink = ({ to, className, children }) => <Link to={to} className={className}>{children}</Link>;

/** Route element of /: the public front page. Somebody already signed in is offered the way back into the app instead of "Buat akun" and "Masuk"; nothing moves them by itself. */
export function HomeRoute() {
  const signedIn = useAuthStore((state) => state.status === 'authenticated');
  return <HomePage signedIn={signedIn} Link={RouterLink} />;
}
