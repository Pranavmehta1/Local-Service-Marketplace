import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../utils/i18nData.js';

const STORAGE_KEY = 'lf_lang';
const SELECTED_FLAG_KEY = 'lf_lang_selected';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'hi' || saved === 'en' ? saved : 'en';
  });

  const [showFirstVisitModal, setShowFirstVisitModal] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem(SELECTED_FLAG_KEY);
  });

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('data-lf-lang', lang);
    localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const setLang = useCallback((nextLang, markSelected = true) => {
    const clean = nextLang === 'hi' ? 'hi' : 'en';
    setLangState(clean);
    localStorage.setItem(STORAGE_KEY, clean);
    if (markSelected) {
      localStorage.setItem(SELECTED_FLAG_KEY, 'true');
      setShowFirstVisitModal(false);
    }
    try {
      window.dispatchEvent(new CustomEvent('lf:lang-changed', { detail: { lang: clean } }));
    } catch {}
  }, []);

  const dismissLangModal = useCallback((chosenLang) => {
    if (chosenLang) {
      setLang(chosenLang, true);
    } else {
      localStorage.setItem(SELECTED_FLAG_KEY, 'true');
      setShowFirstVisitModal(false);
    }
  }, [setLang]);

  const t = useCallback(
    (key, fallback = '') => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      if (dict && dict[key] !== undefined) return dict[key];
      if (TRANSLATIONS.en && TRANSLATIONS.en[key] !== undefined) return TRANSLATIONS.en[key];
      return fallback || key;
    },
    [lang]
  );

  return (
    <I18nContext.Provider value={{ lang, setLang, t, showFirstVisitModal, dismissLangModal }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
