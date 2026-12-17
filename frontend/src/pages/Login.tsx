import { ArrowRight, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Brand } from '../components/Brand';

export function Login() {
  const [params] = useSearchParams();
  const [loading, setLoading] = useState(false);

  function signIn() {
    setLoading(true);
    window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/auth/login`;
  }

  return (
    <main className="auth-page">
      <section className="card w-full max-w-sm space-y-6 p-6 sm:p-8">
        <Brand />
        <div>
          <h1>Renovate dashboard</h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-500">
            Track outdated dependencies, open pull requests and Renovate adoption across your repositories.
          </p>
        </div>
        {params.get('reason') === 'team' && (
          <p role="alert" className="rounded-hds-md bg-critical-50 p-3 text-sm text-critical-200">
            Your GitHub account does not have access. Contact your administrator.
          </p>
        )}
        <button onClick={signIn} disabled={loading} className="btn-primary w-full">
          {loading ? <>Signing in... <Loader2 className="size-4 animate-spin" /></>
            : <>Sign in with GitHub <ArrowRight className="size-4" /></>}
        </button>
        <p className="text-xs leading-relaxed text-neutral-400">
          Access depends on your organization or team membership. By signing in, you agree to our terms and conditions.
        </p>
      </section>
    </main>
  );
}
