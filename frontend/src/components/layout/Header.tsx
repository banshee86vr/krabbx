import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { GitBranch, LayoutDashboard, LogOut, Package, RefreshCw, Settings, Trophy, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useScan } from '../../context/ScanContext';
import { Brand } from '../Brand';

const destinations = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/repositories', label: 'Repositories', icon: GitBranch },
  { to: '/dependencies', label: 'Dependencies', icon: Package },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function Account() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!trigger.current?.parentElement?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  return (
    <div className="relative" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={event => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button ref={trigger} aria-expanded={open} aria-label="Account" onClick={() => setOpen(!open)}
        className="grid size-11 place-items-center rounded-full hover:bg-neutral-200">
        {user?.avatar_url
          ? <img src={user.avatar_url} alt="" className="size-8 rounded-full" />
          : <User className="size-5" />}
      </button>
      {open && (
        <div className="card animate-fadeIn absolute top-full right-0 z-10 w-[min(16rem,80vw)] p-3 text-sm shadow-hds-surface-overlay">
          <p className="font-semibold">{user?.name || user?.login}</p>
          <p className="mb-2 text-neutral-500">{user?.email}</p>
          <button className="btn-secondary w-full" onClick={async () => {
            await logout();
            navigate('/login');
          }}><LogOut className="size-4" /> Log out</button>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const { scan, organizationScan: { mutate, isPending, isError, reset } } = useScan();
  const busy = isPending || scan.isScanning;
  return (
    <header className="sticky top-0 z-30 bg-neutral-50">
      <div className="frame brand-plate flex items-center justify-between gap-2">
        <Link to="/" className="flex min-h-11 items-center"><Brand /></Link>
        <nav aria-label="Main" className="destinations">
          {destinations.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}>
              <Icon className="size-[25px] lg:hidden" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-3">
          <button className="btn-primary px-3" onClick={() => mutate()} disabled={busy}>
            <RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} />
            Scan
          </button>
          <Account />
        </div>
      </div>
      {isError && !busy && (
        <div className="frame flex items-center justify-between text-sm text-critical-200" role="alert">
          Could not start the scan. Try again.
          <button className="btn-ghost" onClick={() => reset()}>Dismiss</button>
        </div>
      )}
      {busy && (
        <div className="frame pb-2 text-xs sm:text-sm">
          <div className="mb-1.5 flex flex-wrap justify-between gap-x-3">
            <span role="status">Scanning repositories. Results may change.</span>
            {scan.totalToScan > 0 && <span>{scan.scannedCount} / {scan.totalToScan}
              {scan.rateLimited && ` (limited from ${scan.totalAvailable})`}</span>}
          </div>
          <div role="progressbar" aria-label="Repository scan" aria-valuenow={scan.totalToScan ? scan.progress : undefined}
            className="h-1 rounded-full bg-neutral-200">
            <div className="h-full origin-left rounded-full bg-action-200 transition-transform duration-200"
              style={{ transform: `scaleX(${scan.progress / 100})` }} />
          </div>
        </div>
      )}
    </header>
  );
}
