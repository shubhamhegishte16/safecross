import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts'
import { ShieldAlert, Lightbulb } from 'lucide-react'
import { api } from '../services/api'
import { useLanguage } from '../hooks/useLanguage'

export default function SafetyInsightsPage() {
  const { t } = useLanguage()
  const [dashboard, setDashboard] = useState(null)
  const [analyses, setAnalyses] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.getDashboard(), api.getAnalyses(), api.getEvents()])
      .then(([dash, an, ev]) => {
        setDashboard(dash)
        setAnalyses(an)
        setEvents(ev)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="card-cream p-10 text-center text-base text-[#4A504A]">
        {t.common.loading}
      </div>
    )
  }

  const s = dashboard?.summary || {}
  const trendData = [...analyses]
    .reverse()
    .map((a) => ({
      name: `#${a.id}`,
      risks: a.total_risk_events,
      pedestrians: a.total_people,
      motorcycles: a.total_motorcycles,
    }))

  const categoryCounts = {}
  events.forEach((e) => {
    categoryCounts[e.involved_objects] = (categoryCounts[e.involved_objects] || 0) + 1
  })
  const categoryData = Object.entries(categoryCounts).map(([name, count]) => ({
    name,
    count,
  }))

  return (
    <div className="w-full space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#292D29]">{t.insights.title}</h1>
        <p className="text-base text-[#4A504A] mt-1">{t.insights.subtitle}</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div className="card-cream p-6">
          <p className="text-sm font-medium text-[#4A504A]">{t.insights.pedestrianStats}</p>
          <p className="text-4xl font-bold text-[#315C46] mt-2">
            {s.total_pedestrians_detected ?? 0}
          </p>
        </div>
        <div className="card-cream p-6">
          <p className="text-sm font-medium text-[#4A504A]">{t.insights.motorcycleStats}</p>
          <p className="text-4xl font-bold text-[#78927D] mt-2">
            {s.total_motorcycles_detected ?? 0}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-cream p-6 space-y-4">
          <h2 className="font-bold text-lg">{t.insights.riskTrend}</h2>
          {trendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-base text-[#4A504A]">
              {t.common.uploadFirst}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <XAxis dataKey="name" tick={{ fontSize: 13, fill: '#4A504A' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 13, fill: '#4A504A' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="risks" stroke="#C75B52" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card-cream p-6 space-y-4">
          <h2 className="font-bold text-lg">{t.insights.commonCategories}</h2>
          {categoryData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-base text-[#4A504A]">
              {t.common.noData}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4A504A' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 13, fill: '#4A504A' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#D69B36" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-cream p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#C75B52]">
            <ShieldAlert className="w-6 h-6" />
            <h2 className="font-bold text-lg text-[#292D29]">{t.insights.patternsTitle}</h2>
          </div>
          <ul className="space-y-2.5 text-base text-[#4A504A] list-disc pl-5 leading-relaxed">
            <li>{t.insights.pattern1}</li>
            <li>{t.insights.pattern2}</li>
          </ul>
        </div>

        <div className="card-cream p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#315C46]">
            <Lightbulb className="w-6 h-6" />
            <h2 className="font-bold text-lg text-[#292D29]">
              {t.insights.interventionsTitle}
            </h2>
          </div>
          <ul className="space-y-2.5 text-base text-[#4A504A] list-disc pl-5 leading-relaxed">
            <li>{t.insights.intervention1}</li>
            <li>{t.insights.intervention2}</li>
            <li>{t.insights.intervention3}</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

