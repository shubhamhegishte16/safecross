import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Video,
  Users,
  Bike,
  AlertTriangle,
  ShieldAlert,
  Trash2,
  PlusCircle,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { api } from '../services/api'
import { useLanguage } from '../hooks/useLanguage'
import RiskBadge from '../components/RiskBadge'

export default function DashboardPage() {
  const { t } = useLanguage()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadDashboard = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getDashboard()
      setData(res)
    } catch (err) {
      setError(err.message || t.common.error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const handleDelete = async (id) => {
    try {
      await api.deleteAnalysis(id)
      loadDashboard()
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) {
    return (
      <div className="card-cream p-12 text-center text-base text-[#4A504A]">
        {t.common.loading}
      </div>
    )
  }

  if (error) {
    return (
      <div className="card-cream p-10 text-center space-y-4">
        <p className="text-[#C75B52] text-base font-semibold">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="px-5 py-2.5 rounded-xl bg-[#315C46] text-white text-sm font-semibold"
        >
          {t.common.retry}
        </button>
      </div>
    )
  }

  const s = data?.summary || {}
  const recentAnalyses = data?.recent_analyses || []
  const recentEvents = data?.recent_events || []

  const riskChartData = [
    { name: t.common.high, value: s.high_risk_events || 0, color: '#C75B52' },
    { name: t.common.medium, value: s.medium_risk_events || 0, color: '#D69B36' },
    { name: t.common.low, value: s.low_risk_events || 0, color: '#548363' },
  ].filter((d) => d.value > 0)

  const detectionChartData = [
    { name: t.analyze.peopleCount, count: s.total_pedestrians_detected || 0 },
    { name: t.analyze.motorcycleCount, count: s.total_motorcycles_detected || 0 },
    { name: t.analyze.bicycleCount, count: s.total_bicycles_detected || 0 },
    { name: t.analyze.vehicleCount, count: s.total_vehicles_detected || 0 },
  ]

  const kpis = [
    { label: t.dashboard.totalVideos, value: s.total_videos_analysed ?? 0, icon: Video, tone: 'text-[#315C46]' },
    { label: t.dashboard.totalPedestrians, value: s.total_pedestrians_detected ?? 0, icon: Users, tone: 'text-[#315C46]' },
    { label: t.dashboard.totalMotorcycles, value: s.total_motorcycles_detected ?? 0, icon: Bike, tone: 'text-[#78927D]' },
    { label: t.dashboard.totalRisks, value: s.total_risky_interactions ?? 0, icon: AlertTriangle, tone: 'text-[#D69B36]' },
    { label: t.dashboard.highRiskEvents, value: s.high_risk_events ?? 0, icon: ShieldAlert, tone: 'text-[#C75B52]' },
    { label: t.dashboard.mediumRiskEvents, value: s.medium_risk_events ?? 0, icon: AlertTriangle, tone: 'text-[#D69B36]' },
  ]

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#292D29]">{t.dashboard.title}</h1>
          <p className="text-base text-[#4A504A] mt-1">{t.dashboard.subtitle}</p>
        </div>
        <Link
          to="/analyze"
          className="inline-flex items-center gap-2 bg-[#315C46] text-white px-5 py-3 rounded-2xl text-base font-semibold hover:bg-[#264937] transition-colors self-start shadow-sm"
        >
          <PlusCircle className="w-5 h-5" />
          <span>{t.dashboard.quickAnalyze}</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div key={kpi.label} className="card-cream p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#4A504A]">{kpi.label}</span>
                <Icon className={`w-5 h-5 shrink-0 ${kpi.tone}`} />
              </div>
              <div className="text-3xl font-bold text-[#292D29]">{kpi.value}</div>
            </div>
          )
        })}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-cream p-6 space-y-4">
          <h2 className="font-bold text-lg text-[#292D29]">
            {t.dashboard.riskDistribution}
          </h2>
          {riskChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-base text-[#4A504A]">
              {t.common.noData}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {riskChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card-cream p-6 space-y-4">
          <h2 className="font-bold text-lg text-[#292D29]">
            {t.dashboard.detectionCategories}
          </h2>
          {(s.total_videos_analysed || 0) === 0 ? (
            <div className="h-64 flex items-center justify-center text-base text-[#4A504A]">
              {t.common.uploadFirst}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={detectionChartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 13, fill: '#4A504A' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 13, fill: '#4A504A' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#315C46" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Analyses & Events */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-cream p-6 space-y-4">
          <h2 className="font-bold text-lg text-[#292D29]">
            {t.dashboard.recentAnalyses}
          </h2>
          {recentAnalyses.length === 0 ? (
            <p className="text-base text-[#4A504A]">{t.dashboard.noAnalyses}</p>
          ) : (
            <div className="space-y-3">
              {recentAnalyses.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-base text-[#292D29] truncate">
                      {item.original_filename}
                    </p>
                    <p className="text-sm text-[#4A504A] mt-0.5">
                      {t.dashboard.frames}: {item.total_frames_processed} Â·{' '}
                      {t.analyze.peopleCount}: {item.total_people} Â·{' '}
                      {t.analyze.motorcycleCount}: {item.total_motorcycles} Â·{' '}
                      {t.analyze.riskEventsFound}: {item.total_risk_events}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-2.5 rounded-xl text-[#4A504A] hover:text-[#C75B52] hover:bg-white transition-colors shrink-0"
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-cream p-6 space-y-4">
          <h2 className="font-bold text-lg text-[#292D29]">
            {t.dashboard.recentEvents}
          </h2>
          {recentEvents.length === 0 ? (
            <p className="text-base text-[#4A504A]">{t.dashboard.noEvents}</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <RiskBadge level={ev.risk_level} />
                    <span className="text-sm text-[#4A504A]">
                      {ev.timestamp} Â· {t.common.confidence}: {(ev.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#292D29]">{ev.involved_objects}</p>
                  <p className="text-sm text-[#4A504A] leading-relaxed">{ev.risk_description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

