export const ACCENT_COLORS = [
  { id: 'orange', label: 'Orange (Default)', dark: '18 90% 74%', value: '16 58% 40%', hover: '16 58% 33%', light: '18 80% 95%', foreground: '16 52% 31%' },
  { id: 'blue', label: 'Cobalt', dark: '215 100% 74%', value: '222 78% 47%', hover: '224 75% 40%', light: '218 100% 96%', foreground: '224 72% 35%' },
  { id: 'green', label: 'Emerald', dark: '161 66% 63%', value: '164 84% 26%', hover: '164 84% 21%', light: '160 65% 94%', foreground: '164 80% 20%' },
  { id: 'violet', label: 'Royal Violet', dark: '262 90% 79%', value: '262 72% 49%', hover: '262 72% 40%', light: '262 83% 96%', foreground: '262 58% 33%' },
  { id: 'rose', label: 'Rose Red', dark: '346 90% 76%', value: '346 80% 41%', hover: '346 80% 34%', light: '346 87% 96%', foreground: '346 62% 31%' },
];

export const DARK_LEVELS = [
  { id: 'standard', label: 'Charcoal (Default)', bg: '0 0% 6%', card: '0 0% 10%' },
  { id: 'navy', label: 'Navy', bg: '222 38% 9%', card: '221 32% 14%' },
  { id: 'deep', label: 'Deep Night', bg: '240 10% 3.9%', card: '240 10% 6%' },
  { id: 'oled', label: 'OLED Black', bg: '0 0% 0%', card: '0 0% 5%' },
  { id: 'midnight', label: 'Midnight Blue', bg: '222 47% 11%', card: '217 33% 17%' },
  { id: 'forest', label: 'Forest Night', bg: '150 20% 8%', card: '150 15% 12%' },
  { id: 'obsidian', label: 'Obsidian', bg: '240 5% 8%', card: '240 4% 12%' },
];

// Use the same palette before mount, after a mode switch and during personalization.
export function applyTheme() {
  const root = document.documentElement;
  const dark = root.classList.contains('dark');
  // The sign-in screens use the brand accent. Keep the workspace choice intact.
  const login = /^\/(demo\/)?login\/*$/i.test(window.location.pathname);
  const accentId = login ? null : localStorage.getItem('theme_accent');
  const accent = ACCENT_COLORS.find(color => color.id === accentId) ?? ACCENT_COLORS[0];
  const levelId = localStorage.getItem('theme_dark_level');
  const level = DARK_LEVELS.find(item => item.id === levelId) ?? DARK_LEVELS[0];

  root.dataset.sidebar = localStorage.getItem('theme_sidebar') === 'navy' ? 'navy' : 'theme';
  root.style.setProperty('--primary', dark ? accent.dark : accent.value);
  root.style.setProperty('--primary-hover', dark ? 'color-mix(in srgb, hsl(var(--primary)), white 15%)' : `hsl(${accent.hover})`);
  root.style.setProperty('--accent-on-dark', accent.dark);
  if (dark) {
    root.style.setProperty('--background', level.bg);
    root.style.setProperty('--card', level.card);
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-foreground');
  } else {
    root.style.removeProperty('--background');
    root.style.removeProperty('--card');
    root.style.setProperty('--accent', accent.light);
    root.style.setProperty('--accent-foreground', accent.foreground);
  }

  const background = getComputedStyle(root).getPropertyValue('--background').trim();
  if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `hsl(${background})`);
}
