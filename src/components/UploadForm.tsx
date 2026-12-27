'use client'

import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/webp'])
const maxTotalBytes = 4 * 1024 * 1024

export default function UploadForm() {
  const router = useRouter()
  const [files, setFiles] = useState<File[]>([])
  const [consented, setConsented] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const chooseFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? [])
    setMessage('')
    if (selected.length < 1 || selected.length > 5) {
      setFiles([])
      setMessage('Choose between 1 and 5 screenshots.')
    } else if (selected.some((file) => !allowedTypes.has(file.type))) {
      setFiles([])
      setMessage('Use PNG, JPEG, or WebP screenshots.')
    } else if (selected.reduce((total, file) => total + file.size, 0) > maxTotalBytes) {
      setFiles([])
      setMessage('The screenshots must total 4 MB or less. Try smaller images.')
    } else {
      setFiles(selected)
    }
    event.target.value = ''
  }

  const parseScreenshots = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!files.length || !consented || busy) return

    setBusy(true)
    setMessage('')
    try {
      const formData = new FormData()
      files.forEach((file) => formData.append('images', file))
      const response = await fetch('/api/parse', { method: 'POST', body: formData })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Could not read those screenshots.')

      sessionStorage.setItem('cutwin_parsed_profile', JSON.stringify(result))
      router.push('/review')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not read those screenshots. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="screen flow-screen">
      <header className="brand-header">
        <a className="wordmark" href="/" aria-label="CU Twin home">CU TWIN</a>
        <span className="edition">CAMPUS CHECK-IN</span>
      </header>
      <section className="page-intro">
        <p className="kicker">STEP 1 OF 2 · THE RECEIPTS</p>
        <h1>Drop the <em>evidence.</em></h1>
        <p>Add 1–5 screenshots from Spotify Wrapped, Beli, or Letterboxd. We’ll extract details for you to review.</p>
      </section>
      <form className="paper-card onboarding-form" onSubmit={parseScreenshots}>
        <label className="field-label" htmlFor="screenshots">SCREENSHOTS · PNG, JPEG, WEBP · UP TO 4 MB TOTAL</label>
        <input id="screenshots" type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={chooseFiles} />
        <p className="upload-subtext">{files.length ? `${files.length} screenshot${files.length === 1 ? '' : 's'} selected` : 'Select up to five screenshots at once.'}</p>
        <label className="consent-row">
          <input type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} />
          <span>I agree to send these images to Gemini for parsing. CU Twin saves the parsed details, not the image files.</span>
        </label>
        {message && <p className="form-message" role="alert">{message}</p>}
        <button className="button" type="submit" disabled={!files.length || !consented || busy}>
          <span>{busy ? 'Reading screenshots…' : 'Scan My Taste'}</span><span aria-hidden="true">→</span>
        </button>
      </form>
    </main>
  )
}