import { useId, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle, Check, Clock, Copy, GitBranch, Key, RefreshCw, Server,
  Settings as SettingsIcon, Trash2, type LucideIcon,
} from 'lucide-react';
import { RevokeTokenDialog } from '../components/RevokeTokenDialog';
import { Select } from '../components/Select';
import { useScan } from '../context/ScanContext';
import { cn, formatDateTime } from '../lib/utils';
import { dashboardApi, settingsApi, tokensApi } from '../services/api';
import type { AppSettings } from '../types';

export function Settings() {
  const settingsQuery = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });
  const settings = settingsQuery.data;
  const targets = settings?.github?.targets?.join(', ') || settings?.githubOrg;

  return (
    <div className="@container animate-fadeIn min-w-0 space-y-5">
      <div>
        <h1>Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">Manage GitHub scans, API access and server configuration.</p>
      </div>

      {settingsQuery.isPending && (
        <div role="status" className="card animate-pulse p-5 text-sm text-neutral-500">Loading settings...</div>
      )}
      {settingsQuery.isError && (
        <LoadError onRetry={() => settingsQuery.refetch()}>
          {settings ? 'Could not refresh settings. Showing the last saved values.' : 'Could not load settings.'}
        </LoadError>
      )}
      {settings && (
        <>
          <GitHubIntegration targets={targets} lastScan={settings.lastFullScanAt} />
          <Scheduler settings={settings} />
        </>
      )}
      <ApiTokens />
      {settings && (
        <div className="grid grid-cols-1 gap-5 @min-[42rem]:grid-cols-2">
          <Section title="System information" icon={Server}>
            <dl className="space-y-4">
              <div>
                <dt className="font-medium text-neutral-600">Storage mode</dt>
                <dd className="mt-2">
                  <span className={settings.storageMode === 'database' ? 'badge-success' : 'badge-warning'}>
                    {settings.storageMode === 'database' ? 'Database' : 'Memory'}
                  </span>
                  <p className="mt-2 text-neutral-500">
                    {settings.storageMode === 'database'
                      ? 'PostgreSQL keeps data across restarts.'
                      : 'In-memory data is lost when the server restarts.'}
                  </p>
                </dd>
              </div>
              <div className="border-t border-neutral-300 pt-4">
                <dt className="font-medium text-neutral-600">Redis session storage</dt>
                <dd className="mt-2">
                  <span className={settings.redis?.connected ? 'badge-success'
                    : settings.redis?.mode === 'required' ? 'badge-danger' : 'badge-neutral'}>
                    {settings.redis?.connected ? 'Connected' : settings.redis?.enabled ? 'Disconnected' : 'Disabled'}
                  </span>
                  <p className="mt-2 text-neutral-500">
                    {settings.redis?.connected
                      ? 'Sessions persist across restarts and support horizontal scaling.'
                      : settings.redis?.mode === 'required'
                        ? 'Redis is required in production but is not connected.'
                        : 'Sessions are stored in memory. Redis is optional in development.'}
                  </p>
                </dd>
              </div>
            </dl>
          </Section>
          <Section title="Environment" icon={SettingsIcon}>
            <p className="text-neutral-500">Set these variables on the server. See <code>.env.example</code> for details.</p>
            <dl className="mt-4 space-y-4 [&_dt]:font-mono [&_dt]:text-xs [&_dt]:text-neutral-500 [&_dd]:mt-1 [&_dd]:text-neutral-700">
              <div>
                <dt>GITHUB_TOKEN</dt>
                <dd>{settings.github?.rateLimit ? 'Configured (hidden)' : 'Not configured or unavailable'}</dd>
              </div>
              <div>
                <dt>GITHUB_TARGETS / GITHUB_ORG</dt>
                <dd>{targets || 'Not configured'}</dd>
              </div>
              <div>
                <dt>AUTH_ENABLED</dt>
                <dd>{(settings.auth?.enabled ?? true) ? 'true (OAuth required for API access)' : 'false (anonymous / local mode)'}</dd>
              </div>
            </dl>
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="card">
      <h2 id={titleId} className="flex items-center gap-3 border-b border-neutral-300 px-4 py-4 @min-[36rem]:px-6">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-action-200" />
        {title}
      </h2>
      <div className="p-4 text-sm @min-[36rem]:p-6">{children}</div>
    </section>
  );
}

function LoadError({ children, onRetry }: { children: ReactNode; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 rounded-hds-md bg-critical-50 px-3 py-2 text-sm text-critical-200">
      <span className="min-w-0 flex-auto">{children}</span>
      <button type="button" className="btn-ghost text-critical-200 hover:bg-critical-100" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}

function GitHubIntegration({ targets, lastScan }: { targets?: string; lastScan: string | null }) {
  const { scan, organizationScan: scanMutation } = useScan();
  const scanning = scanMutation.isPending || scan.isScanning;
  const status = useQuery({
    queryKey: ['dashboard', 'github-status'],
    queryFn: dashboardApi.getGitHubStatus,
    refetchInterval: 60000,
  });
  const { rateLimit, percentUsed } = status.data ?? {};
  const used = Math.max(0, Math.min(100, percentUsed ?? 0));

  return (
    <Section title="GitHub integration" icon={GitBranch}>
      <dl className="grid grid-cols-1 gap-5 @min-[36rem]:grid-cols-2 @min-[36rem]:gap-8">
        <div>
          <dt className="font-medium">GitHub targets</dt>
          <dd className="mt-2">
            {targets ? (
              <span className="block font-mono text-neutral-700">{targets}</span>
            ) : (
              <span className="badge-warning">Not configured</span>
            )}
            <p className="mt-2 text-neutral-500">
              Set <code>GITHUB_TARGETS</code> to a comma-separated list or <code>GITHUB_ORG</code> to a single owner.
            </p>
          </dd>
        </div>
        <div>
          <dt className="font-medium">API rate limit</dt>
          <dd className="mt-2 space-y-2">
            {status.isPending && <p role="status" className="text-neutral-500">Loading rate limit...</p>}
            {status.isError && (
              <LoadError onRetry={() => status.refetch()}>Could not load the GitHub rate limit.</LoadError>
            )}
            {rateLimit && !status.isError && (
              <>
                <div className="flex flex-wrap justify-between gap-x-3 text-neutral-700">
                  <span>{rateLimit.remaining.toLocaleString()} / {rateLimit.limit.toLocaleString()} remaining</span>
                  <span className="text-neutral-500">{used}% used</span>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-neutral-300">
                  <div
                    className={cn('h-full origin-left rounded-full transition-transform',
                      used > 80 ? 'bg-critical-200' : used > 50 ? 'bg-warning-200' : 'bg-success-200')}
                    style={{ transform: `scaleX(${used / 100})` }}
                  />
                </div>
                <p className="text-neutral-500">Resets at {new Date(rateLimit.reset).toLocaleTimeString()}</p>
              </>
            )}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-300 pt-4">
        <div>
          <p className="text-neutral-500">Last full scan</p>
          <p className="mt-1 font-medium text-neutral-700">{formatDateTime(lastScan)}</p>
        </div>
        <button type="button" className="btn-primary" disabled={scanning} onClick={() => scanMutation.mutate()}>
          <RefreshCw aria-hidden="true" className={cn('size-4', scanning && 'animate-spin')} />
          {scanning ? 'Scanning...' : 'Scan now'}
        </button>
      </div>
    </Section>
  );
}

type ScheduleDraft = Parameters<typeof settingsApi.update>[0];

const schedulerFields: {
  key: keyof ScheduleDraft;
  label: string;
  description: string;
  options: { value: string; label: string }[];
}[] = [
  {
    key: 'scanIntervalMinutes',
    label: 'Scan interval',
    description: 'How often to check for dependency updates.',
    options: [
      { value: '15', label: 'Every 15 minutes' },
      { value: '30', label: 'Every 30 minutes' },
      { value: '60', label: 'Every hour' },
      { value: '120', label: 'Every 2 hours' },
      { value: '360', label: 'Every 6 hours' },
      { value: '720', label: 'Every 12 hours' },
      { value: '1440', label: 'Every 24 hours' },
    ],
  },
  {
    key: 'maxScanLimit',
    label: 'Rate limit protection',
    description: 'Limit repositories per full scan to reduce GitHub API usage.',
    options: [
      { value: '0', label: 'All repositories' },
      { value: '5', label: 'First 5 repositories' },
      { value: '10', label: 'First 10 repositories' },
      { value: '20', label: 'First 20 repositories' },
      { value: '50', label: 'First 50 repositories' },
      { value: '100', label: 'First 100 repositories' },
    ],
  },
];

function Scheduler({ settings }: { settings: AppSettings }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ScheduleDraft>({});
  const update = useMutation({
    mutationFn: ({ key, value }: { key: keyof ScheduleDraft; value: number }) =>
      settingsApi.update({ [key]: value }),
    onSuccess: (saved, { key }) => {
      queryClient.setQueryData(['settings'], saved);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      setDraft(current => ({ ...current, [key]: undefined }));
    },
  });

  return (
    <Section title="Scheduler" icon={Clock}>
      <div className="grid grid-cols-1 gap-5 @min-[42rem]:grid-cols-2 @min-[42rem]:gap-8">
        {schedulerFields.map(({ key, label, description, options }) => {
          const saved = settings[key] ?? (key === 'scanIntervalMinutes' ? 60 : 0);
          const value = draft[key] ?? saved;
          const isCurrent = update.variables?.key === key;
          const saving = isCurrent && update.isPending;
          return (
            <div key={key}>
              <p className="mb-2 font-medium">{label}</p>
              <div className="flex items-start gap-2">
                <Select
                  className="flex-1"
                  label={label}
                  options={options}
                  value={String(value)}
                  placeholder={key === 'scanIntervalMinutes' ? `Every ${value} minutes` : `First ${value} repositories`}
                  disabled={saving}
                  onChange={next => {
                    if (isCurrent && !update.isPending) update.reset();
                    setDraft(current => ({ ...current, [key]: Number(next) === saved ? undefined : Number(next) }));
                  }}
                />
                <button
                  type="button"
                  className="btn-primary shrink-0"
                  aria-label={`Save ${label.toLowerCase()}`}
                  disabled={value === saved || update.isPending}
                  onClick={() => update.mutate({ key, value })}
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
              <p className="mt-2 text-neutral-500">{description}</p>
              {isCurrent && update.isError && (
                <p role="alert" className="mt-2 text-critical-200">Could not save {label.toLowerCase()}. Try again.</p>
              )}
              {isCurrent && update.isSuccess && (
                <p role="status" className="mt-2 text-success-200">{label} saved.</p>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function ApiTokens() {
  const queryClient = useQueryClient();
  const nameId = useId();
  const listHeading = useRef<HTMLHeadingElement>(null);
  const [name, setName] = useState('');
  const [readOnly, setReadOnly] = useState(false);
  const [created, setCreated] = useState<{ id: string; token: string } | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; name: string; trigger: HTMLButtonElement } | null>(null);
  const tokens = useQuery({ queryKey: ['api-tokens'], queryFn: tokensApi.list });
  const create = useMutation({
    mutationFn: () => tokensApi.create(name.trim(), readOnly ? ['read'] : ['read', 'write']),
    onSuccess: ({ id, token }) => {
      setCreated({ id, token });
      setName('');
      setReadOnly(false);
      queryClient.invalidateQueries({ queryKey: ['api-tokens'] });
    },
  });
  const revoke = useMutation({
    mutationFn: tokensApi.revoke,
    onSuccess: (_, id) => {
      setCreated(current => current?.id === id ? null : current);
      queryClient.invalidateQueries({ queryKey: ['api-tokens'] });
    },
  });

  return (
    <Section title="API tokens" icon={Key}>
      <p className="text-neutral-500">Create a personal token for MCP clients and automation. The full token is shown only once.</p>
      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={event => {
          event.preventDefault();
          if (name.trim() && !create.isPending) create.mutate();
        }}
      >
        <div className="min-w-0 flex-[1_1_14rem]">
          <label htmlFor={nameId} className="mb-2 block font-medium">Token name</label>
          <input
            id={nameId}
            type="text"
            required
            maxLength={120}
            autoComplete="off"
            value={name}
            disabled={create.isPending}
            onChange={event => setName(event.target.value)}
            placeholder="e.g. Release automation"
            className="input"
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={readOnly}
            disabled={create.isPending}
            onChange={event => setReadOnly(event.target.checked)}
          />
          Read-only
        </label>
        <button type="submit" className="btn-primary" disabled={!name.trim() || create.isPending}>
          {create.isPending ? 'Creating...' : 'Create token'}
        </button>
      </form>
      {create.isError && <p role="alert" className="mt-3 text-critical-200">Could not create the token. Try again.</p>}
      {created && <CreatedToken key={created.id} token={created.token} onDismiss={() => setCreated(null)} />}

      <h3 ref={listHeading} tabIndex={-1} className="mt-6 border-t border-neutral-300 pt-4 text-base">Active tokens</h3>
      {tokens.isPending && <p role="status" className="mt-3 text-neutral-500">Loading tokens...</p>}
      {tokens.isError && <LoadError onRetry={() => tokens.refetch()}>Could not load API tokens.</LoadError>}
      {tokens.isSuccess && !tokens.data.data.length && <p className="mt-2 text-neutral-500">No API tokens yet.</p>}
      {revoke.isError && <p role="alert" className="mt-2 text-critical-200">Could not revoke the token. Try again.</p>}
      {revoke.isSuccess && <p role="status" className="mt-2 text-success-200">Token revoked.</p>}
      <ul className="divide-y divide-neutral-300">
        {tokens.data?.data.map(token => (
          <li key={token.id} className="flex flex-wrap items-center justify-between gap-3 py-4 last:pb-0">
            <div className="min-w-0 flex-[1_1_16rem]">
              <p className="font-medium text-neutral-700">{token.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                <code>{token.tokenPrefix}...</code>
                <span>Scopes: {token.scopes.join(', ')}</span>
                <span>Created {formatDateTime(token.createdAt)}</span>
              </div>
            </div>
            <button
              type="button"
              aria-label={`Revoke ${token.name}`}
              aria-haspopup="dialog"
              aria-disabled={revoke.isPending}
              className="btn border border-critical-200/60 text-critical-200 hover:bg-critical-50 aria-disabled:opacity-60"
              onClick={event => {
                if (revoke.isPending) return;
                event.currentTarget.focus({ preventScroll: true });
                setConfirm({ id: token.id, name: token.name, trigger: event.currentTarget });
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              {revoke.isPending && revoke.variables === token.id ? 'Revoking...' : 'Revoke'}
            </button>
          </li>
        ))}
      </ul>
      {confirm && (
        <RevokeTokenDialog
          name={confirm.name}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            setConfirm(null);
            revoke.mutate(confirm.id, {
              onSuccess: () => {
                if (document.activeElement === confirm.trigger) listHeading.current?.focus();
              },
            });
          }}
        />
      )}
    </Section>
  );
}

function CreatedToken({ token, onDismiss }: { token: string; onDismiss: () => void }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  return (
    <div className="mt-4 space-y-3 rounded-hds-lg border border-warning-200/50 bg-warning-50 p-4">
      <p role="status" className="flex items-start gap-2 font-medium text-warning-200">
        <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
        Copy this token now. You will not see it again.
      </p>
      <code className="block select-all break-all rounded-hds-md bg-neutral-50 p-3 text-neutral-700">{token}</code>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(token);
              setCopy('copied');
            } catch {
              setCopy('failed');
            }
          }}
        >
          {copy === 'copied' ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
          <span aria-live="polite">{copy === 'copied' ? 'Copied' : 'Copy'}</span>
        </button>
        <button type="button" className="btn-secondary" onClick={onDismiss}>Dismiss</button>
      </div>
      {copy === 'failed' && <p role="alert" className="text-warning-200">Could not copy automatically. Select and copy the token manually.</p>}
    </div>
  );
}
