import { Navigate } from 'react-router-dom';
import { useStore } from '../store/useStore';

interface Props {
  children: React.ReactNode;
}

export default function AuthGuard({ children }: Props) {
  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const token = useStore((s) => s.token);

  if (!isAuthenticated || !token) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
