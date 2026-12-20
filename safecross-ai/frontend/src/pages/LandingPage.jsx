import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Upload,
  Cpu,
  AlertTriangle,
  Users,
  Eye,
  Languages,
  Lock,
  Activity,
} from 'lucide-react'
import { useLanguage } from '../hooks/useLanguage'

export default function LandingPage() {
  const { t } = useLanguage()

  return (
    <div className="w-full space-y-14">
      {/* Hero Section — Full Width */}
      <section className="pt-2 lg:pt-6">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#315C46]/10 text-[#315C46] font-mono text-sm font-semibold border border-[#315C46]/20">
              <span className="w-2 h-2 rounded-full bg-[#315C46] animate-pulse" />
              {t.landing.heroBadge}
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#222622] leading-[1.12]">
              {t.landing.heroTitle}
            </h1>
            <p className="text-lg text-[#4A504A] leading-relaxed max-w-3xl">
              {t.landing.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/analyze"
                className="inline-flex items-center gap-2.5 bg-[#315C46] text-white px-7 py-3.5 rounded-2xl font-semibold text-base hover:bg-[#264937] hover:-translate-y-0.5 transition-all shadow-sm"
              >
                <span>{t.landing.ctaAnalyze}</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 bg-white text-[#222622] border border-[#DFDBD0] px-7 py-3.5 rounded-2xl font-semibold text-base hover:bg-[#E6E2D6]/40 hover:-translate-y-0.5 transition-all"
              >
                {t.landing.ctaFeatures}
              </a>
            </div>
            <p className="text-base font-semibold text-[#315C46] pt-1">{t.brand.theme}</p>
          </div>

          {/* Gen-Z Bento Telemetry Card */}
          <div className="lg:col-span-5">
            <div className="card-cream p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-[#E6E2D6] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#315C46]/10 text-[#315C46] flex items-center justify-center">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#315C46]">
                      {t.brand.name}
                    </p>
                    <p className="text-base font-bold text-[#222622]">{t.brand.tagline}</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full font-mono text-xs font-semibold bg-[#548363]/15 text-[#315C46]">
                  YOLO11n · CPU
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#DFDBD0]">
                  <p className="text-sm font-medium text-[#4A504A]">{t.analyze.peopleCount}</p>
                  <p className="font-mono text-lg font-bold text-[#315C46] mt-1">COCO #0</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#DFDBD0]">
                  <p className="text-sm font-medium text-[#4A504A]">{t.analyze.motorcycleCount}</p>
                  <p className="font-mono text-lg font-bold text-[#315C46] mt-1">COCO #3</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#DFDBD0]">
                  <p className="text-sm font-medium text-[#4A504A]">{t.analyze.bicycleCount}</p>
                  <p className="font-mono text-lg font-bold text-[#4A504A] mt-1">COCO #1</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#DFDBD0]">
                  <p className="text-sm font-medium text-[#4A504A]">{t.analyze.vehicleCount}</p>
                  <p className="font-mono text-sm font-bold text-[#4A504A] mt-2">
                    CAR · BUS · TRUCK
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3.5 py-1 rounded-full font-mono text-xs font-semibold bg-[#C75B52]/12 text-[#B3433A] border border-[#C75B52]/25">
                  HIGH RISK
                </span>
                <span className="px-3.5 py-1 rounded-full font-mono text-xs font-semibold bg-[#D69B36]/15 text-[#8A5D10] border border-[#D69B36]/30">
                  MEDIUM RISK
                </span>
                <span className="px-3.5 py-1 rounded-full font-mono text-xs font-semibold bg-[#548363]/12 text-[#315C46] border border-[#548363]/25">
                  LOW RISK
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#D69B36]/10 border border-[#D69B36]/30 text-sm font-medium text-[#222622] leading-relaxed">
                {t.brand.pocNotice}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="card-cream p-8 sm:p-10 text-center space-y-4">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#222622]">
          {t.landing.problemTitle}
        </h2>
        <p className="text-[#4A504A] text-base sm:text-lg leading-relaxed max-w-4xl mx-auto">
          {t.landing.problemDesc}
        </p>
      </section>

      {/* How It Works */}
      <section className="space-y-7">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-center text-[#222622]">
          {t.landing.howTitle}
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="card-cream p-7 space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#315C46]/10 text-[#315C46] flex items-center justify-center">
              <Upload className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-[#222622]">{t.landing.step1Title}</h3>
            <p className="text-base text-[#4A504A] leading-relaxed">{t.landing.step1Desc}</p>
          </div>
          <div className="card-cream p-7 space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#315C46]/10 text-[#315C46] flex items-center justify-center">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-[#222622]">{t.landing.step2Title}</h3>
            <p className="text-base text-[#4A504A] leading-relaxed">{t.landing.step2Desc}</p>
          </div>
          <div className="card-cream p-7 space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#D69B36]/15 text-[#8A5D10] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-xl text-[#222622]">{t.landing.step3Title}</h3>
            <p className="text-base text-[#4A504A] leading-relaxed">{t.landing.step3Desc}</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="space-y-7">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-center text-[#222622]">
          {t.landing.featuresTitle}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card-cream p-6 space-y-3">
            <Users className="w-7 h-7 text-[#315C46]" />
            <h3 className="font-display font-bold text-lg text-[#222622]">{t.landing.feat1Title}</h3>
            <p className="text-base text-[#4A504A] leading-relaxed">{t.landing.feat1Desc}</p>
          </div>
          <div className="card-cream p-6 space-y-3">
            <Eye className="w-7 h-7 text-[#315C46]" />
            <h3 className="font-display font-bold text-lg text-[#222622]">{t.landing.feat2Title}</h3>
            <p className="text-base text-[#4A504A] leading-relaxed">{t.landing.feat2Desc}</p>
          </div>
          <div className="card-cream p-6 space-y-3">
            <Languages className="w-7 h-7 text-[#315C46]" />
            <h3 className="font-display font-bold text-lg text-[#222622]">{t.landing.feat3Title}</h3>
            <p className="text-base text-[#4A504A] leading-relaxed">{t.landing.feat3Desc}</p>
          </div>
          <div className="card-cream p-6 space-y-3">
            <Lock className="w-7 h-7 text-[#315C46]" />
            <h3 className="font-display font-bold text-lg text-[#222622]">{t.landing.feat4Title}</h3>
            <p className="text-base text-[#4A504A] leading-relaxed">{t.landing.feat4Desc}</p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="card-cream p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-3xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#222622]">
            {t.landing.aboutTitle}
          </h2>
          <p className="text-base sm:text-lg text-[#4A504A]">{t.landing.aboutDesc}</p>
        </div>
        <Link
          to="/analyze"
          className="inline-flex items-center gap-2.5 bg-[#315C46] text-white px-7 py-3.5 rounded-2xl font-semibold text-base hover:bg-[#264937] hover:-translate-y-0.5 transition-all shrink-0"
        >
          <span>{t.landing.ctaAnalyze}</span>
          <ArrowRight className="w-5 h-5" />
        </Link>
      </section>
    </div>
  )
}

