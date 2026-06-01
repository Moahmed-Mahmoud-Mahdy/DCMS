import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { translations } from '@/lib/translations'

export type Language = 'ar' | 'en'

interface LanguageState {
  language: Language
  dir: 'rtl' | 'ltr'
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: 'ar',
      dir: 'rtl' as const,
      setLanguage: (lang: Language) => {
        set({ language: lang, dir: lang === 'ar' ? 'rtl' : 'ltr' })
        if (typeof document !== 'undefined') {
          document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
          document.documentElement.lang = lang
        }
      },
      t: (key: string) => {
        const { language } = get()
        return translations[language]?.[key] || translations['ar']?.[key] || key
      },
    }),
    {
      name: 'dcms-language',
      partialize: (state) => ({ language: state.language, dir: state.dir }),
    }
  )
)
