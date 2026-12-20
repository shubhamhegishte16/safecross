import { useEffect, useState } from 'react'
import { Eye, X } from 'lucide-react'
import { api } from '../services/api'
import { useLanguage } from '../hooks/useLanguage'
import RiskBadge from '../components/RiskBadge'

export default function RiskMonitoringPage() {
  const { t } = useLanguage()
  const [events, setEvents] = useState([])
  const [analyses, setAnalyses] = useState([])
  const [riskFilter, setRiskFilter] = useState('ALL')
  const [analysisFilter, setAnalysisFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedEvidence, setSelectedEvidence] = useState(null)

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [evRes, anRes] = await Promise.all([
        api.getEvents({
          risk_level: riskFilter,
          analysis_id: analysisFilter ? Number(analysisFilter) : undefined,
        }),
        api.getAnalyses(),
      ])
      setEvents(evRes)
      setAnalyses(anRes)
    } catch (err) {
      setError(err.message || t.common.error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [riskFilter, analysisFilter])

  return (
    <div className="w-full space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#292D29]">{t.risks.title}</h1>
        <p className="text-base text-[#4A504A] mt-1">{t.risks.subtitle}</p>
      </div>

      {/* Filters */}
      <div className="card-cream p-5 flex flex-col sm:flex-row gap-5">
        <div className="flex-1 space-y-1.5">
          <label className="text-sm font-semibold text-[#4A504A]">{t.risks.filterLevel}</label>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="w-full bg-[#F7F5EC] border border-[#E6E2D6] rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#315C46]"
          >
            <option value="ALL">{t.common.all}</option>
            <option value="HIGH">{t.common.high}</option>
            <option value="MEDIUM">{t.common.medium}</option>
            <option value="LOW">{t.common.low}</option>
          </select>
        </div>

        <div className="flex-1 space-y-1.5">
          <label className="text-sm font-semibold text-[#4A504A]">{t.risks.filterAnalysis}</label>
          <select
            value={analysisFilter}
            onChange={(e) => setAnalysisFilter(e.target.value)}
            className="w-full bg-[#F7F5EC] border border-[#E6E2D6] rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#315C46]"
          >
            <option value="">{t.risks.allAnalyses}</option>
            {analyses.map((a) => (
              <option key={a.id} value={a.id}>
                #{a.id} â€” {a.original_filename}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="card-cream p-10 text-center text-base text-[#4A504A]">{t.common.loading}</div>
      ) : error ? (
        <div className="card-cream p-10 text-center text-base text-[#C75B52]">{error}</div>
      ) : events.length === 0 ? (
        <div className="card-cream p-10 text-center text-base text-[#4A504A]">
          {t.risks.noMatchingEvents}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {events.map((ev) => (
            <div key={ev.id} className="card-cream p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <RiskBadge level={ev.risk_level} />
                <span className="text-sm text-[#4A504A]">
                  {t.common.timestamp}: {ev.timestamp} Â· {t.common.confidence}:{' '}
                  {(ev.confidence * 100).toFixed(0)}%
                </span>
              </div>
              <div>
                <p className="text-xs font-medium text-[#4A504A]">{t.risks.involvedUsers}</p>
                <p className="text-base font-bold text-[#292D29] mt-0.5">{ev.involved_objects}</p>
              </div>
              <p className="text-sm text-[#4A504A] leading-relaxed">{ev.risk_description}</p>
              {ev.evidence_path ? (
                <button
                  type="button"
                  onClick={() => setSelectedEvidence(ev)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#315C46] hover:underline"
                >
                  <Eye className="w-4 h-4" />
                  <span>{t.risks.evidencePreview}</span>
                </button>
              ) : (
                <span className="text-sm text-[#4A504A]">{t.risks.noEvidence}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Evidence Lightbox Modal */}
      {selectedEvidence && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 border border-[#E6E2D6]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <RiskBadge level={selectedEvidence.risk_level} />
                <span className="font-bold text-base">{selectedEvidence.involved_objects}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvidence(null)}
                className="p-2 rounded-xl hover:bg-[#F7F5EC]"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={api.getEvidenceUrl(selectedEvidence.evidence_path)}
              alt={selectedEvidence.involved_objects}
              className="w-full rounded-xl border border-[#E6E2D6]"
            />
            <p className="text-sm text-[#4A504A]">{selectedEvidence.risk_description}</p>
          </div>
        </div>
      )}
    </div>
  )
}

