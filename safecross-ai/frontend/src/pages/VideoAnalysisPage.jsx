import { useRef, useState } from 'react'
import { Upload, Play, FileVideo, Download, Loader2, CheckCircle2, AlertCircle, Film } from 'lucide-react'
import { api } from '../services/api'
import { useLanguage } from '../hooks/useLanguage'
import RiskBadge from '../components/RiskBadge'

const ALLOWED_EXT = ['.mp4', '.avi', '.mov']
const MAX_BYTES = 100 * 1024 * 1024

function parseTimestampSec(ts) {
  if (!ts) return 0
  const parts = ts.split(':')
  if (parts.length !== 2) return 0
  return Number(parts[0]) * 60 + Number(parts[1])
}

export default function VideoAnalysisPage() {
  const { t } = useLanguage()
  const inputRef = useRef(null)

  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [playheadSec, setPlayheadSec] = useState(0)

  const validateAndSelect = (selected) => {
    setError(null)
    setResult(null)
    if (!selected) return

    const lower = selected.name.toLowerCase()
    const hasValidExt = ALLOWED_EXT.some((ext) => lower.endsWith(ext))
    if (!hasValidExt) {
      setError(t.analyze.invalidType)
      return
    }
    if (selected.size === 0) {
      setError(t.analyze.emptyFile)
      return
    }
    if (selected.size > MAX_BYTES) {
      setError(t.analyze.invalidSize)
      return
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelect(e.dataTransfer.files[0])
    }
  }

  const handleAnalyze = async () => {
    if (!file || processing) return
    setProcessing(true)
    setError(null)
    try {
      const res = await api.analyzeVideo(file)
      setResult(res)
    } catch (err) {
      setError(err.message || t.common.error)
    } finally {
      setProcessing(false)
    }
  }

  const handleDownloadReport = async () => {
    if (!result) return
    try {
      const report = await api.getReport(result.id)
      const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `safecross-report-${result.id}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="w-full space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#292D29]">{t.analyze.title}</h1>
        <p className="text-base text-[#4A504A] mt-1">{t.analyze.subtitle}</p>
      </div>

      {/* Upload Dropzone */}
      <div className="card-cream p-6 sm:p-8 space-y-6">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
          }}
          className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-colors ${
            dragActive
              ? 'border-[#315C46] bg-[#315C46]/5'
              : 'border-[#E6E2D6] hover:border-[#78927D] bg-[#F7F5EC]/60'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".mp4,.avi,.mov,video/mp4,video/x-msvideo,video/quicktime"
            className="hidden"
            onChange={(e) => validateAndSelect(e.target.files?.[0])}
          />
          <Upload className="w-12 h-12 text-[#315C46] mx-auto mb-3" />
          <p className="font-semibold text-base sm:text-lg text-[#292D29]">
            {t.analyze.dropzoneTitle}
          </p>
          <p className="text-sm text-[#4A504A] mt-1">{t.analyze.dropzoneHint}</p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#C75B52]/10 border border-[#C75B52]/30 text-[#C75B52] text-base flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {file && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <div className="flex items-center gap-3 min-w-0">
                <FileVideo className="w-6 h-6 text-[#315C46] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm text-[#4A504A]">{t.analyze.selectedFile}</p>
                  <p className="text-base font-semibold text-[#292D29] truncate">
                    {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={processing}
                className="inline-flex items-center justify-center gap-2 bg-[#315C46] text-white px-6 py-3 rounded-2xl text-base font-semibold hover:bg-[#264937] disabled:opacity-60 transition-colors shrink-0"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{t.analyze.analyzing}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    <span>{t.analyze.startAnalysis}</span>
                  </>
                )}
              </button>
            </div>

            {processing && (
              <p className="text-sm text-[#4A504A]">{t.analyze.processingNote}</p>
            )}

            {previewUrl && (
              <video
                src={previewUrl}
                controls
                className="w-full max-h-[420px] rounded-2xl border border-[#E6E2D6] bg-black"
              />
            )}
          </div>
        )}
      </div>

      {/* Analysis Results */}
      {result && (
        <div className="card-cream p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E2D6] pb-4">
            <div className="flex items-center gap-2.5 text-[#315C46]">
              <CheckCircle2 className="w-6 h-6" />
              <h2 className="text-xl font-bold text-[#292D29]">{t.analyze.resultsTitle}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {result.annotated_video_path && (
                <a
                  href={api.getEvidenceUrl(result.annotated_video_path)}
                  download={`safecross-annotated-${result.id}.webm`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#315C46] text-white text-sm font-semibold hover:bg-[#264937] transition-colors"
                >
                  <Film className="w-4 h-4" />
                  <span>Download Annotated Video</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleDownloadReport}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E6E2D6] bg-[#F7F5EC] text-sm font-semibold hover:bg-[#E6E2D6]/50 transition-colors self-start"
              >
                <Download className="w-4 h-4 text-[#315C46]" />
                <span>{t.common.downloadReport}</span>
              </button>
            </div>
          </div>

          <p className="text-sm text-[#548363] font-semibold">{t.analyze.uploadSuccess}</p>

          {/* Annotated Video Playback with Live Risk Indicator */}
          {result.annotated_video_path && (
            <div className="space-y-3 p-5 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-display font-bold text-base text-[#222622]">
                  AI Annotated Video Playback (Bounding Boxes + Live Risk Banner)
                </span>
                <span className="font-mono text-xs text-[#4A504A]">
                  Playhead: {playheadSec.toFixed(1)}s
                </span>
              </div>
              <video
                src={api.getEvidenceUrl(result.annotated_video_path)}
                controls
                onTimeUpdate={(e) => setPlayheadSec(e.currentTarget.currentTime)}
                className="w-full max-h-[460px] rounded-xl border border-[#E6E2D6] bg-black"
              />
              {(() => {
                const active = (result.events || []).find(
                  (ev) => Math.abs(parseTimestampSec(ev.timestamp) - playheadSec) <= 1.5
                )
                const level = active ? active.risk_level : 'LOW'
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-white border border-[#E6E2D6]">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-[#4A504A]">
                        Current Risk Status:
                      </span>
                      <RiskBadge level={level} />
                      {active && (
                        <span className="text-sm font-bold text-[#222622]">
                          {active.involved_objects}
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-[#4A504A]">
                      {active
                        ? active.risk_description
                        : 'No proximity conflict flagged at this timestamp.'}
                    </span>
                  </div>
                )
              })()}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <p className="text-sm text-[#4A504A]">{t.analyze.framesProcessed}</p>
              <p className="text-2xl font-bold mt-1">{result.total_frames_processed}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <p className="text-sm text-[#4A504A]">{t.analyze.peopleCount}</p>
              <p className="text-2xl font-bold mt-1 text-[#315C46]">{result.total_people}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <p className="text-sm text-[#4A504A]">{t.analyze.motorcycleCount}</p>
              <p className="text-2xl font-bold mt-1 text-[#315C46]">{result.total_motorcycles}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <p className="text-sm text-[#4A504A]">{t.analyze.bicycleCount}</p>
              <p className="text-2xl font-bold mt-1">{result.total_bicycles}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <p className="text-sm text-[#4A504A]">{t.analyze.vehicleCount}</p>
              <p className="text-2xl font-bold mt-1">{result.total_vehicles}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6]">
              <p className="text-sm text-[#4A504A]">{t.analyze.riskEventsFound}</p>
              <p className="text-2xl font-bold mt-1 text-[#C75B52]">{result.total_risk_events}</p>
            </div>
          </div>

          {result.events && result.events.length > 0 ? (
            <div className="space-y-4">
              <h3 className="font-bold text-base text-[#292D29]">
                {t.analyze.riskEventsFound} ({result.events.length})
              </h3>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                {result.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-2xl bg-[#F7F5EC] border border-[#E6E2D6] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <RiskBadge level={ev.risk_level} />
                      <span className="text-sm text-[#4A504A]">
                        {t.common.timestamp}: {ev.timestamp} Â· {t.common.confidence}:{' '}
                        {(ev.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="text-base font-bold text-[#292D29]">{ev.involved_objects}</p>
                    <p className="text-sm text-[#4A504A] leading-relaxed">{ev.risk_description}</p>
                    {ev.evidence_path && (
                      <img
                        src={api.getEvidenceUrl(ev.evidence_path)}
                        alt={ev.involved_objects}
                        className="w-full rounded-xl border border-[#E6E2D6] object-cover max-h-52"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-base text-[#4A504A]">{t.analyze.noRiskFound}</p>
          )}

          <p className="text-sm text-[#4A504A] border-t border-[#E6E2D6] pt-4">
            {t.common.disclaimer}
          </p>
        </div>
      )}
    </div>
  )
}

