import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function Select({ label, options, value, onChange, disabled, placeholder, className }: SelectProps) {
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const search = useRef({ text: '', time: 0 });
  const [active, setActive] = useState<number | null>(null);
  const selected = options.findIndex(option => option.value === value);
  const isOpen = active !== null && !!options[active] && !disabled;

  // Portal the list outside scrolling cards and transformed page containers.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const list = listRef.current;
    if (!isOpen || !trigger || !list) return;

    const viewport = window.visualViewport;
    const place = () => {
      const rect = trigger.getBoundingClientRect();
      const left = (viewport?.offsetLeft ?? 0) + 8;
      const top = (viewport?.offsetTop ?? 0) + 8;
      const right = left + (viewport?.width ?? window.innerWidth) - 16;
      const bottom = top + (viewport?.height ?? window.innerHeight) - 16;
      const width = Math.min(Math.max(rect.width, 176), right - left);
      list.style.width = `${width}px`;
      list.style.left = `${Math.max(left, Math.min(rect.left, right - width))}px`;
      const below = bottom - rect.bottom - 4;
      const above = rect.top - top - 4;
      const overlap = Math.max(below, above) < 54;
      const flip = below < Math.min(list.scrollHeight + 2, 288) && above > below;
      list.style.maxHeight = `${Math.min(overlap ? bottom - top : flip ? above : below, 288)}px`;
      list.style.top = `${overlap ? top : flip ? rect.top - 4 : rect.bottom + 4}px`;
      list.style.transform = !overlap && flip ? 'translateY(-100%)' : '';
      return rect.bottom >= top && rect.top <= bottom && rect.right >= left && rect.left <= right;
    };
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.contains(target) && !list.contains(target)) setActive(null);
    };
    const onScroll = (event: Event) => {
      if (event.target !== list && !place()) setActive(null);
    };

    place();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    observer?.observe(trigger);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', place);
    viewport?.addEventListener('resize', place);
    viewport?.addEventListener('scroll', onScroll);
    return () => {
      observer?.disconnect();
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', place);
      viewport?.removeEventListener('resize', place);
      viewport?.removeEventListener('scroll', onScroll);
    };
  }, [isOpen, options.length]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || active === null) return;
    const item = list.children[active] as HTMLElement;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
    }
  }, [active, isOpen]);

  const choose = (optionValue: string) => {
    setActive(null);
    triggerRef.current?.focus({ preventScroll: true });
    onChange(optionValue);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    switch (event.key) {
      case 'ArrowDown':
        setActive(isOpen ? Math.min(active + 1, last) : Math.max(selected, 0));
        break;
      case 'ArrowUp':
        setActive(isOpen ? Math.max(active - 1, 0) : selected < 0 ? last : selected);
        break;
      case 'Home':
        setActive(0);
        break;
      case 'End':
        setActive(last);
        break;
      case 'Enter':
      case ' ':
        if (isOpen) choose(options[active].value);
        else setActive(Math.max(selected, 0));
        break;
      case 'Escape':
        if (!isOpen) return;
        event.stopPropagation();
        setActive(null);
        break;
      case 'Tab':
        setActive(null);
        return;
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.altKey || event.metaKey) return;
        const now = event.timeStamp;
        const prefix = now - search.current.time < 600 ? search.current.text : '';
        const text = prefix + event.key.toLowerCase();
        search.current = { text, time: now };
        const match = options.findIndex(option => option.label.toLowerCase().startsWith(text));
        if (match >= 0) setActive(match);
      }
    }
    event.preventDefault();
  };

  return (
    <div className={cn('min-w-0 max-w-full', className)}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={isOpen ? `${listId}-${active}` : undefined}
        disabled={disabled || !options.length}
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          setActive(isOpen ? null : Math.max(selected, 0));
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        className="input items-center justify-between gap-2 text-left text-sm transition-colors aria-expanded:border-action-200 disabled:cursor-not-allowed"
      >
        <span className="min-w-0 [overflow-wrap:anywhere]">{options[selected]?.label ?? placeholder ?? 'Select...'}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn('size-4 shrink-0 text-neutral-500 transition-transform', isOpen && 'rotate-180 text-action-200')}
        />
      </button>

      {isOpen && createPortal(
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          onMouseDown={event => event.preventDefault()}
          className="fixed z-[80] overflow-y-auto overscroll-contain rounded-hds-lg border border-neutral-300 bg-neutral-100 p-1 shadow-hds-surface-overlay"
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === selected}
              onClick={() => choose(option.value)}
              className={cn(
                'flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-hds-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-200',
                active === index && 'bg-neutral-200 ring-1 ring-inset ring-action-200',
                selected === index && 'font-medium text-action-200'
              )}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">{option.label}</span>
              {index === selected && <Check aria-hidden="true" className="size-4 shrink-0" />}
            </li>
          ))}
        </ul>,
        document.body
      )}
    </div>
  );
}
