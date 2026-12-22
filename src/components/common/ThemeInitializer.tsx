import { useEffect } from 'react';
import { applyTheme } from '@/lib/theme-config';

export function ThemeInitializer() {
  useEffect(() => {
    applyTheme();
    const observer = new MutationObserver(applyTheme);
    observer.observe(document.documentElement, { attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return null;
}
