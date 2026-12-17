import React, {createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANG_KEY = '@retalors_lang_v1';

export type AppLanguage = 'en' | 'ur';

type LanguageContextValue = {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (en: string, ur?: string) => string;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  toggleLang: () => undefined,
  t: (en: string) => en,
});

export function LanguageProvider({children}: {children: ReactNode}) {
  const [lang, setLangState] = useState<AppLanguage>('en');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LANG_KEY)
      .then(stored => {
        if (active && (stored === 'en' || stored === 'ur')) {
          setLangState(stored);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    AsyncStorage.setItem(LANG_KEY, next).catch(() => {});
  }, []);

  const toggleLang = useCallback(() => {
    setLangState(prev => {
      const next: AppLanguage = prev === 'en' ? 'ur' : 'en';
      AsyncStorage.setItem(LANG_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const t = useCallback(
    (en: string, ur?: string) => {
      if (lang === 'ur' && ur) {
        return ur;
      }
      return en;
    },
    [lang],
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, toggleLang, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang(): LanguageContextValue {
  return useContext(LanguageContext);
}
