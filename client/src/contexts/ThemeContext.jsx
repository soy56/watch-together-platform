import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../utils/supabase';

const ThemeContext = createContext();

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

export function ThemeProvider({ children }) {
  const { user } = useAuth();
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    localStorage.setItem('theme', theme);
    
    if (user) {
      supabase
        .from('profiles')
        .update({ theme })
        .eq('id', user.id)
        .then(({ error }) => {
          if (error) console.error('Failed to sync theme:', error);
        });
    }
  }, [theme, user]);

  useEffect(() => {
    if (user) {
      supabase
        .from('profiles')
        .select('theme')
        .eq('id', user.id)
        .single()
        .then(({ data, error }) => {
          if (data && !error && data.theme) {
            setTheme(data.theme);
          }
        });
    }
  }, [user]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
