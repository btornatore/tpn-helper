import { useEffect, useState } from 'react';
import type { ThemePreference } from '../types/preferences';

export function useTheme(
  themePreference: ThemePreference,
  onChangeTheme: (next: ThemePreference) => void,
) {
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedIsDark =
    themePreference === 'dark' || (themePreference === 'system' && systemPrefersDark);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    document.documentElement.classList.toggle('dark', resolvedIsDark);
    document.documentElement.style.colorScheme = resolvedIsDark ? 'dark' : 'light';
  }, [resolvedIsDark]);

  return {
    themePreference,
    resolvedIsDark,
    setTheme: onChangeTheme,
  };
}
