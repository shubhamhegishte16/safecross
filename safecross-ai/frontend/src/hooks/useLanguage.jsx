import { createContext, useContext, useEffect, useState } from 'react'
import { TRANSLATIONS } from '../translations'

const STORAGE_KEY = 'safecross_lang'
const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved && TRANSLATIONS[saved] ? saved : 'en'
    } catch {
      return 'en'
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Ignore storage errors in restricted environments
    }
    document.documentElement.lang = lang
  }, [lang])

  const setLang = (next) => {
    if (TRANSLATIONS[next]) {
      setLangState(next)
    }
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return ctx
}
