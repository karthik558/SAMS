import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyTheme } from '@/lib/theme-config';

export function ThemeInitializer() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    applyTheme();
    const observer = new MutationObserver(applyTheme);
    observer.observe(document.documentElement, { attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
