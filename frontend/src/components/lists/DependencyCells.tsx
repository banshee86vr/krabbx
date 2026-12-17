import {
  ArrowRight, Box, Code, Container, ExternalLink, GitBranch, Globe, Package, Settings2, Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  getDependencyTypeColor, getDependencyTypeIcon, getDependencyTypeLabel, getUpdateTypeColor,
} from '../../lib/utils';

const icons: Record<string, LucideIcon> = {
  Box, Code, Container, GitBranch, Globe, Package, Settings2, Zap,
};

interface Versions {
  currentVersion: string | null;
  latestVersion: string | null;
}

export function versions(row: Versions) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1 font-mono">
      <span><span className="sr-only">Current: </span>{row.currentVersion || '-'}</span>
      <ArrowRight aria-hidden="true" className="size-3 shrink-0" />
      <span className="text-neutral-700"><span className="sr-only">Latest: </span>{row.latestVersion || '-'}</span>
    </span>
  );
}

export function dependencyType({ dependencyType: type }: { dependencyType: string | null }) {
  if (!type) return 'Unknown';
  const Icon = icons[getDependencyTypeIcon(type)];
  return (
    <span className={getDependencyTypeColor(type)}>
      <Icon aria-hidden="true" className="size-3 shrink-0" />
      {getDependencyTypeLabel(type)}
    </span>
  );
}

export function updateBadge({ updateType, isOutdated }: { updateType: string | null; isOutdated?: boolean }) {
  // A closed PR clears isOutdated but can leave the prior update type in storage.
  if (isOutdated === false) return <span className="badge-neutral">Current</span>;
  if (updateType) return <span className={getUpdateTypeColor(updateType)}>{updateType}</span>;
  if (isOutdated) return <span className="badge-warning">Outdated</span>;
  return <span className="badge-neutral">Open</span>;
}

export function PullRequestLink({ url, number }: { url: string; number: number | null }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={number ? `View PR #${number}` : 'View pull request'}
      className="inline-flex min-h-11 items-center gap-1 font-semibold lg:min-h-6"
    >
      {number ? `#${number}` : 'PR'}
      <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
    </a>
  );
}
