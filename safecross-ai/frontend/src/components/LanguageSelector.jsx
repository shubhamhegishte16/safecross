import { Globe } from 'lucide-react'
import { LANGUAGES } from '../translations'
import { useLanguage } from '../hooks/useLanguage'

export default function LanguageSelector({ className = '' }) {
  const { lang, setLang, t } = useLanguage()

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <Globe className="w-4 h-4 text-[#315C46] shrink-0" aria-hidden="true" />
      <select
        aria-label={t.nav.language}
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="bg-[#F7F5EC] border border-[#E6E2D6] text-[#292D29] text-[15px] font-medium rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#315C46] cursor-pointer"
      >
        {LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.native}
          </option>
        ))}
      </select>
    </div>
  )
}
