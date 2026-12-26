'use client';
import {useEffect, useState} from 'react';
import Experience from './Experience';

type Props = {locale: 'es' | 'en'; view: 'workspace' | 'guest' | 'preview'; path: string; mode: 'edit' | 'query'};

/**
 * Static-export (public demo) variant of the route pages: a static host cannot hand
 * `searchParams` or unknown `[id]` segments to a server component, so the same values are
 * read from the URL in the browser. In server mode the pages keep using searchParams.
 */
export default function ClientRoute({locale, view, path, mode}: Props) {
  const [route, setRoute] = useState<{routeId?: string; guestId?: string} | null>(null);
  /* eslint-disable react-hooks/set-state-in-effect -- the route values come from the browser URL, an external system: a static export cannot read them at build time, and reading them during render would not match the server markup */
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (mode === 'edit') {
      const match = window.location.pathname.match(/\/events\/([^/]+)\/edit\/?$/);
      const id = match ? decodeURIComponent(match[1]) : undefined;
      setRoute({routeId: id && id !== '_' ? id : undefined});
    } else {
      setRoute({routeId: query.get('draft') ?? undefined, guestId: query.get('guest') ?? undefined});
    }
  }, [mode]);
  /* eslint-enable react-hooks/set-state-in-effect */
  if (!route) return null;
  return <Experience locale={locale} view={view} routeId={route.routeId} guestId={route.guestId} path={path} />;
}
