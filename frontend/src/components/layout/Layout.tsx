import { useLayoutEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-neutral-50 focus:p-3" href="#content">
        Skip to content
      </a>
      <Header />
      <main className="frame" id="content" tabIndex={-1}>{children}</main>
    </>
  );
}
