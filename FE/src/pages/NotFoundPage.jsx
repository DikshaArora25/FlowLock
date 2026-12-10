import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export const NotFoundPage = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const homePath = isAuthenticated ? '/dashboard' : '/';
  const homeLabel = isAuthenticated ? 'Go to Workspace' : 'Back to Home';

  return (
    <div className="min-h-screen bg-flow-primary text-flow-main flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-flow-secondary border border-flow-border rounded-2xl p-8 sm:p-10 text-center shadow-flow-lg">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-flow-accent/15 border border-flow-accent/30 text-3xl mb-5">
          🔒
        </div>
        <p className="text-xs font-extrabold tracking-[0.2em] uppercase text-flow-accent mb-2">
          Error 404
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-flow-main mb-3">
          Page Not Found
        </h1>
        <p className="text-sm text-flow-muted leading-relaxed mb-6">
          The route{' '}
          <code className="px-2 py-0.5 rounded bg-flow-card border border-flow-border text-flow-main text-xs font-mono">
            {location.pathname}
          </code>{' '}
          does not exist in FlowLock or may have been moved.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-secondary"
          >
            ← Go Back
          </button>
          <Link to={homePath} className="btn btn-primary no-underline">
            {homeLabel} →
          </Link>
        </div>
      </div>
    </div>
  );
};
