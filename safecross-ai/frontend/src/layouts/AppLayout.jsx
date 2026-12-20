import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Video,
  AlertTriangle,
  BarChart3,
  Info,
  Home,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useLanguage } from '../hooks/useLanguage'
import LanguageSelector from '../components/LanguageSelector'

export default function AppLayout({ children }) {
  const { t } = useLanguage()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/analyze', label: t.nav.analyze, icon: Video },
    { to: '/risks', label: t.nav.risks, icon: AlertTriangle },
    { to: '/insights', label: t.nav.insights, icon: BarChart3 },
    { to: '/about', label: t.nav.about, icon: Info },
  ]

  const desktopLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[15px] font-semibold transition-all whitespace-nowrap ${
      isActive
        ? 'bg-[#315C46] text-white shadow-sm'
        : 'text-[#292D29]/80 hover:text-[#292D29] hover:bg-[#F7F5EC]'
    }`

  const mobileLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3.5 rounded-2xl text-base font-semibold transition-colors ${
      isActive
        ? 'bg-[#315C46] text-white shadow-sm'
        : 'text-[#292D29] hover:bg-[#E6E2D6]/50'
    }`

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EC] text-[#292D29]">
      {/* Unified Persistent Glass Header across ALL pages */}
      <header className="sticky top-0 z-30 bg-[#F7F5EC]/85 backdrop-blur-md border-b border-[#E6E2D6]">
        <div className="w-full px-4 sm:px-8 lg:px-12 h-[86px] flex items-center justify-between gap-4">
          {/* Bold Brand Wordmark */}
          <Link to="/" className="flex items-center gap-3.5 shrink-0 group">
            <div className="w-12 h-12 rounded-2xl bg-[#315C46] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-2xl tracking-tight text-[#222622] leading-none">
                  {t.brand.name}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#548363]/15 text-[#315C46] font-mono text-xs font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#548363] animate-pulse" />
                  LOCAL AI
                </span>
              </div>
              <div className="text-sm font-medium text-[#4A504A] hidden sm:block mt-0.5">
                {t.brand.tagline}
              </div>
            </div>
          </Link>

          {/* Segmented Pill Nav Bar */}
          <nav
            className="hidden xl:flex items-center gap-1 bg-white/95 border border-[#E6E2D6] p-1.5 rounded-2xl shadow-xs"
            aria-label="Main Navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={desktopLinkClass}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <LanguageSelector />
            <Link
              to="/analyze"
              className="hidden md:inline-flex items-center gap-2 bg-[#315C46] text-white px-4 py-2.5 rounded-xl text-[15px] font-semibold hover:bg-[#264937] transition-all shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t.landing.ctaAnalyze}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="xl:hidden p-2.5 rounded-xl bg-white border border-[#E6E2D6] hover:bg-[#E6E2D6]/50 transition-colors"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5 text-[#292D29]" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full border-l border-[#E6E2D6] flex flex-col z-50 shadow-xl">
            <div className="p-5 border-b border-[#E6E2D6] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#315C46] text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="font-display font-bold text-lg text-[#292D29]">
                  {t.brand.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F7F5EC]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={mobileLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            <div className="p-4 border-t border-[#E6E2D6] text-xs text-[#777B73] leading-relaxed">
              {t.brand.pocNotice}
            </div>
          </div>
        </div>
      )}

      {/* Full-Width Main Content */}
      <main className="flex-1 w-full px-4 sm:px-8 lg:px-12 py-8">
        {children}
      </main>

      {/* Consistent Footer */}
      <footer className="mt-auto border-t border-[#E6E2D6] bg-white py-5">
        <div className="w-full px-4 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#4A504A]">
          <span>{t.landing.footerNote}</span>
          <span className="font-semibold text-[#315C46]">{t.brand.hackathon}</span>
        </div>
      </footer>
    </div>
  )
}
