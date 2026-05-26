'use client'

import { useLanguageStore, type Language } from '@/stores/language-store'
import { Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const languages: { value: Language; label: string; nativeLabel: string }[] = [
  { value: 'ar', label: 'Arabic', nativeLabel: 'عربي' },
  { value: 'en', label: 'English', nativeLabel: 'EN' },
]

export function LanguageToggle() {
  const { language, setLanguage } = useLanguageStore()

  const currentLang = languages.find((l) => l.value === language)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 sm:h-11 sm:w-11 relative"
        >
          <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span className="sr-only">Toggle language</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.value}
            onClick={() => setLanguage(lang.value)}
            className={`flex items-center justify-between cursor-pointer ${
              language === lang.value
                ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-semibold'
                : ''
            }`}
          >
            <span>{lang.nativeLabel}</span>
            <span className="text-xs text-muted-foreground">{lang.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
