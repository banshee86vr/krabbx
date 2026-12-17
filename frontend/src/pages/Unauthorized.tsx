import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../components/Brand';

export function Unauthorized() {
  return (
    <main className="auth-page">
      <section className="card w-full max-w-sm space-y-6 p-6 sm:p-8">
        <Brand />
        <div>
          <h1>Access denied</h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-500">
            Your GitHub account does not meet the access rules for this dashboard.
            Check your organization or team membership with your administrator.
          </p>
        </div>
        <Link to="/login" className="btn-primary w-full">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      </section>
    </main>
  );
}
