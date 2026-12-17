import { useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Trash2 } from 'lucide-react';

interface RevokeTokenDialogProps {
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RevokeTokenDialog({ name, onCancel, onConfirm }: RevokeTokenDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const previousFocus = document.activeElement;
    const root = document.getElementById('root');
    const wasInert = root?.inert;
    const html = document.documentElement;
    const htmlOverflow = html.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    if (root) root.inert = true;
    cancelRef.current?.focus();

    return () => {
      html.style.overflow = htmlOverflow;
      document.body.style.overflow = bodyOverflow;
      if (root) root.inert = !!wasInert;
      if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      } else if (event.key === 'Tab') {
        // Both Tab directions cycle between the only two controls.
        event.preventDefault();
        const next = document.activeElement === cancelRef.current ? confirmRef : cancelRef;
        next.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey, true);
    return () => document.removeEventListener('keydown', handleKey, true);
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto overscroll-contain bg-neutral-50/75 p-4 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-neutral-50 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
      onClick={event => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="card animate-fadeIn w-full max-w-md border-neutral-300 p-5 shadow-hds-surface-overlay [overflow-wrap:anywhere] sm:p-6"
      >
        <h2 id={titleId} className="flex items-center gap-2">
          <Trash2 aria-hidden="true" className="size-5 shrink-0 text-critical-200" />
          Revoke API token?
        </h2>
        <p id={descriptionId} className="mt-3 text-sm leading-relaxed text-neutral-600">
          Clients using <strong className="text-neutral-700">{name}</strong> will immediately lose access.
          This cannot be undone.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button ref={cancelRef} type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            className="btn bg-critical-200 text-neutral-50 hover:bg-critical-300"
            onClick={onConfirm}
          >
            Revoke token
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
