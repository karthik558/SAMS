import { applyTheme } from './lib/theme-config';

// Initialize theme class before React mounts (CSP-safe)
try {
  const root = document.documentElement;
  
  // 1. Dark Mode
  const storedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = storedTheme ? storedTheme === 'dark' : prefersDark;
  
  if (isDark) root.classList.add('dark');
  else root.classList.remove('dark');

  applyTheme();
} catch (e) {
  console.error("Theme init failed", e);
}
