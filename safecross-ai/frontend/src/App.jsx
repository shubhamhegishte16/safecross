import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LanguageProvider } from './hooks/useLanguage'
import AppLayout from './layouts/AppLayout'
import LandingPage from './pages/LandingPage'
import DashboardPage from './pages/DashboardPage'
import VideoAnalysisPage from './pages/VideoAnalysisPage'
import RiskMonitoringPage from './pages/RiskMonitoringPage'
import SafetyInsightsPage from './pages/SafetyInsightsPage'
import AboutPage from './pages/AboutPage'

export function AppRoutes() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/analyze" element={<VideoAnalysisPage />} />
        <Route path="/risks" element={<RiskMonitoringPage />} />
        <Route path="/insights" element={<SafetyInsightsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </LanguageProvider>
  )
}
