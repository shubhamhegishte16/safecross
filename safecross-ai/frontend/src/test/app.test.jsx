import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LanguageProvider } from '../hooks/useLanguage'
import { AppRoutes } from '../App'

function renderAt(initialRoute = '/') {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </LanguageProvider>
  )
}

describe('SafeCross AI Frontend', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('renders the landing page in English by default', () => {
    renderAt('/')
    expect(screen.getByText('Making Every Road Safer with AI.')).toBeInTheDocument()
    expect(screen.getAllByText('Start Analysing').length).toBeGreaterThanOrEqual(1)
  })

  it('switches languages across English, Hindi, and Tamil and persists in localStorage', () => {
    renderAt('/')
    const selector = screen.getByLabelText('Language')

    fireEvent.change(selector, { target: { value: 'hi' } })
    expect(screen.getByText('AI के साथ हर सड़क को सुरक्षित बनाना।')).toBeInTheDocument()
    expect(localStorage.getItem('safecross_lang')).toBe('hi')

    fireEvent.change(selector, { target: { value: 'ta' } })
    expect(screen.getByText('AI மூலம் ஒவ்வொரு சாலையையும் பாதுகாப்பாக்குதல்.')).toBeInTheDocument()
    expect(localStorage.getItem('safecross_lang')).toBe('ta')
  })

  it('renders dashboard empty state when backend has no analyses', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        summary: {
          total_videos_analysed: 0,
          total_pedestrians_detected: 0,
          total_motorcycles_detected: 0,
          total_bicycles_detected: 0,
          total_vehicles_detected: 0,
          total_risky_interactions: 0,
          high_risk_events: 0,
          medium_risk_events: 0,
          low_risk_events: 0,
        },
        recent_analyses: [],
        recent_events: [],
      }),
    })

    renderAt('/dashboard')
    await waitFor(() => {
      expect(screen.getByText('No video analyses recorded yet.')).toBeInTheDocument()
    })
  })

  it('rejects unsupported file extensions on the video analysis page', () => {
    const { container } = renderAt('/analyze')
    const fileInput = container.querySelector('input[type="file"]')
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' })

    fireEvent.change(fileInput, { target: { files: [badFile] } })
    expect(
      screen.getByText('Unsupported file type. Please select an MP4, AVI, or MOV video.')
    ).toBeInTheDocument()
  })
})
