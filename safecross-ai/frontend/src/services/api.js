const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options)
  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body && body.detail) detail = body.detail
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(detail)
  }
  return res.json()
}

export const api = {
  getHealth: () => request('/api/health'),
  getDashboard: () => request('/api/dashboard'),
  getAnalyses: () => request('/api/analyses'),
  getAnalysis: (id) => request(`/api/analyses/${id}`),
  deleteAnalysis: (id) => request(`/api/analyses/${id}`, { method: 'DELETE' }),
  getReport: (id) => request(`/api/reports/${id}`),
  getEvents: ({ risk_level, analysis_id } = {}) => {
    const params = new URLSearchParams()
    if (risk_level && risk_level !== 'ALL') params.set('risk_level', risk_level)
    if (analysis_id) params.set('analysis_id', String(analysis_id))
    const qs = params.toString()
    return request(`/api/events${qs ? `?${qs}` : ''}`)
  },
  analyzeVideo: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return request('/api/analyze', {
      method: 'POST',
      body: formData,
    })
  },
  getEvidenceUrl: (evidencePath) => {
    if (!evidencePath) return null
    if (evidencePath.startsWith('http')) return evidencePath
    return `${API_BASE}${evidencePath}`
  },
}
