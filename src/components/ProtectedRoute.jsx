import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './LoadingState';

export default function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="card p-10">
          <p className="text-xs font-bold uppercase tracking-widest text-rose-600">Access Restricted</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Permission Required</h1>
          <p className="mt-2 text-sm text-slate-500">
            Your current role (<span className="font-semibold capitalize">{user.role}</span>) does
            not have access to this dashboard.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
