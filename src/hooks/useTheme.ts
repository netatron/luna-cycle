import { useEffect } from 'react';
import { useProfile } from '@/hooks/useProfile';

export function useTheme() {
  const { data: profile } = useProfile();

  useEffect(() => {
    // Apply theme from profile when it loads
    if (profile?.theme) {
      if (profile.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [profile?.theme]);

  return profile?.theme || 'light';
}

// Component that applies theme globally - use in App.tsx
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useTheme();
  return children;
}
