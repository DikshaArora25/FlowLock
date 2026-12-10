import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isVerifying } = useAuth();
  const location = useLocation();

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-flow-primary flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-flow-muted">
          <div className="w-8 h-8 border-2 border-flow-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ?? <Outlet />;
};
