import { useEffect, useState } from 'react';

export function navigate(path) {
  const target = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function useHashPath() {
  const [path, setPath] = useState(() => window.location.hash.replace(/^#/, '') || '/dashboard');

  useEffect(() => {
    const onHashChange = () => {
      setPath(window.location.hash.replace(/^#/, '') || '/dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return path;
}

export function parsePath(path) {
  return String(path)
    .split('?')[0]
    .replace(/^\/+/, '')
    .split('/')
    .filter(Boolean);
}
