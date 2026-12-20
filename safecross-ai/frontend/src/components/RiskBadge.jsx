import { useLanguage } from '../hooks/useLanguage'

export default function RiskBadge({ level }) {
  const { t } = useLanguage()
  const norm = (level || 'LOW').toUpperCase()

  const styles = {
    HIGH: 'bg-[#C75B52]/12 text-[#C75B52] border-[#C75B52]/30',
    MEDIUM: 'bg-[#D69B36]/15 text-[#9A6B16] border-[#D69B36]/35',
    LOW: 'bg-[#548363]/12 text-[#315C46] border-[#548363]/30',
  }

  const label = norm === 'HIGH' ? t.common.high : norm === 'MEDIUM' ? t.common.medium : t.common.low

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[norm] || styles.LOW
      }`}
    >
      {label}
    </span>
  )
}
