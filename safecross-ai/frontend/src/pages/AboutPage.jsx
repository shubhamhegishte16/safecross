import { useLanguage } from '../hooks/useLanguage'

export default function AboutPage() {
  const { t } = useLanguage()

  const sections = [
    { title: t.about.problemHeading, body: t.about.problemBody },
    { title: t.about.solutionHeading, body: t.about.solutionBody },
    { title: t.about.aiHeading, body: t.about.aiBody },
    { title: t.about.usersHeading, body: t.about.usersBody },
  ]

  return (
    <div className="w-full space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#292D29]">{t.about.title}</h1>
        <p className="text-base text-[#4A504A] mt-1">{t.about.subtitle}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {sections.map((sec) => (
          <div key={sec.title} className="card-cream p-6 space-y-2.5">
            <h2 className="font-bold text-xl text-[#315C46]">{sec.title}</h2>
            <p className="text-base text-[#292D29] leading-relaxed">{sec.body}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-cream p-6 space-y-3 border-[#D69B36]/40 bg-[#D69B36]/5">
          <h2 className="font-bold text-xl text-[#9A6B16]">{t.about.limitationsHeading}</h2>
          <ul className="space-y-2 text-base text-[#292D29] list-disc pl-5 leading-relaxed">
            {t.about.limitationsList.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="card-cream p-6 space-y-3">
          <h2 className="font-bold text-xl text-[#315C46]">{t.about.futureHeading}</h2>
          <p className="text-base text-[#292D29] leading-relaxed">{t.about.futureBody}</p>
        </div>
      </div>
    </div>
  )
}

