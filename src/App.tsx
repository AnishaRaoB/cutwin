'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import SignupCounter from './components/SignupCounter'
import { createClient } from './lib/supabase'

type Route = '/' | '/upload' | '/review' | '/poster-preview' | '/drop'

const steps: Route[] = ['/', '/upload', '/review', '/poster-preview', '/drop']

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5V20h14v-5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

function routeFromPath(): Route {
  if (typeof window === 'undefined') return '/'
  const path = window.location.pathname as Route
  return steps.includes(path) ? path : '/'
}

function Button({
  children,
  onClick,
  secondary = false,
  className = '',
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  secondary?: boolean
  className?: string
  disabled?: boolean
}) {
  return (
    <button className={`button ${secondary ? 'button--secondary' : ''} ${className}`} onClick={onClick} disabled={disabled}>
      <span>{children}</span>
      {!secondary && <ArrowIcon />}
    </button>
  )
}

function BrandHeader({ onHome }: { onHome: () => void }) {
  return (
    <header className="brand-header">
      <button onClick={onHome} className="wordmark" aria-label="CU Twin home">
        CU TWIN
      </button>
      <span className="edition">MORNINGSIDE · 01/19</span>
    </header>
  )
}

function Landing({ go }: { go: (route: Route) => void }) {
  const [sent, setSent] = useState(false)
  const [email, setEmail] = useState('')
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const digitRefs = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('authError')) {
      setMessage('That sign-in link expired or was already used. Request a new one.')
      window.history.replaceState({}, '', '/')
    }
  }, [])

  const updateDigit = (value: string, index: number) => {
    const next = [...digits]
    const entered = value.replace(/\D/g, '').slice(-1)
    next[index] = entered
    setDigits(next)
    if (entered && index < 5) digitRefs.current[index + 1]?.focus()
  }

  const sendCode = async () => {
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@(?:columbia|barnard)\.edu$/.test(normalizedEmail)) {
      setMessage('Use a valid @columbia.edu or @barnard.edu email address.')
      return
    }

    setBusy(true)
    setMessage('')
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email: normalizedEmail,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) throw error
      setEmail(normalizedEmail)
      setDigits(['', '', '', '', '', ''])
      setSent(true)
    } catch (error) {
      const errorText = error instanceof Error ? error.message : ''
      setMessage(/rate limit|too many requests/i.test(errorText)
        ? 'Supabase temporarily limited sign-in emails after several requests. Check your inbox for the latest link, and wait before requesting another.'
        : errorText || 'Could not send a sign-in code. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const verifyCode = async () => {
    const token = digits.join('')
    if (!/^\d{6}$/.test(token)) {
      setMessage('Enter the six-digit code from your email.')
      return
    }

    setBusy(true)
    setMessage('')
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
      if (error) throw error
      if (!data.user) throw new Error('We could not verify your account. Request a new code.')

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', data.user.id)
        .maybeSingle()
      if (profileError) throw profileError

      if (profile) window.location.assign('/locked-in')
      else window.location.assign('/upload')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'That code could not be verified. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="screen landing">
      <BrandHeader onHome={() => go('/')} />
      <div className="status-pill">
        <span className="pulse-dot" /> <SignupCounter />
      </div>
      <section className="hero">
        <p className="kicker">CAMPUS FRIENDSHIP, MINUS THE SMALL TALK</p>
        <h1>CU TWIN —<br /><em>See you, twin.</em></h1>
        <p className="hero-copy">
          Spotify said your audio twin is a 42-year-old Taurus in Toronto. We’re finding your actual twin in Morningside Heights.
        </p>
      </section>
      <div className="step-strip" aria-label="How it works">
        <span><b>01.</b> VERIFY .EDU</span><i>→</i>
        <span><b>02.</b> DROP RECAPS</span><i>→</i>
        <span><b>03.</b> MEET JAN 19</span>
      </div>
      <section className="paper-card checkin-card">
        <div className="tape">CAMPUS CHECK-IN</div>
        <h2>Prove you go here <span aria-hidden="true">🪪</span></h2>
        {!sent ? (
          <>
            <label className="field-label" htmlFor="email">COLUMBIA OR BARNARD EMAIL</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="uni@columbia.edu or uni@barnard.edu"
            />
            <Button onClick={() => void sendCode()}>{busy ? 'Sending…' : 'Send the Code'}</Button>
            <p className="microcopy">Strictly CC, Barnard, SEAS, GS &amp; Grad. Zero passwords, zero spam.</p>
          </>
        ) : (
          <div className="otp-panel">
            <p className="field-label">CHECK YOUR LIONMAIL / BARNARD INBOX</p>
            <div className="otp-row">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { digitRefs.current[index] = el }}
                  aria-label={`Code digit ${index + 1}`}
                  inputMode="numeric"
                  value={digit}
                  onChange={(event) => updateDigit(event.target.value, index)}
                />
              ))}
            </div>
            <p className="microcopy">Enter the 6-digit code, or open the sign-in link from your email to continue.</p>
            <Button onClick={() => void verifyCode()}>{busy ? 'Checking…' : 'Verify Code'}</Button>
            <button className="text-link" onClick={() => { setSent(false); setMessage('') }}>Use a different email</button>
          </div>
        )}
        {message && <p className="form-message" role="alert">{message}</p>}
      </section>
      <p className="bottom-note">MADE FOR THE 1 TRAIN’S MOST INTERESTING PASSENGERS.</p>
    </main>
  )
}

type UploadKind = 'spotify' | 'beli' | 'letterboxd'

function UploadCard({
  kind,
  tag,
  title,
  subtext,
  uploaded,
  onUpload,
  children,
}: {
  kind: UploadKind
  tag: string
  title: ReactNode
  subtext: string
  uploaded: boolean
  onUpload: () => void
  children?: ReactNode
}) {
  return (
    <section className={`upload-card upload-card--${kind}`}>
      <span className="category-tag">{tag}</span>
      <label className={`dropzone ${uploaded ? 'dropzone--done' : ''}`}>
        <input type="file" accept="image/*" onChange={onUpload} />
        <span className="upload-icon">{uploaded ? '✓' : <UploadIcon />}</span>
        <span className="upload-title">{uploaded ? 'Receipt added — looking good.' : title}</span>
        <span className="upload-subtext">{uploaded ? 'Tap to swap this screenshot' : subtext}</span>
      </label>
      {children}
    </section>
  )
}

function Upload({ go }: { go: (route: Route) => void }) {
  const [uploaded, setUploaded] = useState<Record<UploadKind, boolean>>({ spotify: false, beli: false, letterboxd: false })
  const [username, setUsername] = useState('')
  const mark = (kind: UploadKind) => setUploaded((current) => ({ ...current, [kind]: true }))

  return (
    <main className="screen flow-screen">
      <BrandHeader onHome={() => go('/')} />
      <section className="page-intro">
        <p className="kicker">STEP 1 OF 2 · THE RECEIPTS</p>
        <h1>Drop the <em>evidence.</em></h1>
        <p>We read your screenshots and save the taste details we find—like favorite artists, songs, spots, and films—to make your match.</p>
      </section>
      <div className="upload-stack">
        <UploadCard
          kind="spotify"
          tag="REQUIRED · MUSIC"
          title={<>Upload your 2026 Spotify Wrapped Audio, twin <span aria-hidden="true">🤞</span></>}
          subtext={'Your "Your Year in Music" card (Top 5 Artists, Top 5 Songs, Minutes & Genre)'}
          uploaded={uploaded.spotify}
          onUpload={() => mark('spotify')}
        >
          <button className="under-link" onClick={() => mark('spotify')}>On Apple Music or didn’t save Wrapped? Type your top 5 instead →</button>
        </UploadCard>
        <UploadCard
          kind="beli"
          tag="OPTIONAL · +FOOD TWIN"
          title={<>Drop your 2026 Beli Plated card <span aria-hidden="true">🍜</span></>}
          subtext="Or a screenshot of your top NYC / Morningside spots"
          uploaded={uploaded.beli}
          onUpload={() => mark('beli')}
        />
        <UploadCard
          kind="letterboxd"
          tag="OPTIONAL · +FILM TWIN"
          title={<>Show us your Letterboxd Four Favorites <span aria-hidden="true">🎬</span></>}
          subtext="Upload a profile screenshot or just type @username"
          uploaded={uploaded.letterboxd}
          onUpload={() => mark('letterboxd')}
        >
          <div className="or-rule"><span>OR</span></div>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="@letterboxd username" />
        </UploadCard>
      </div>
      <div className="sticky-action">
        <Button onClick={() => go('/review')}>Scan My Taste</Button>
        <span>LOCAL SCAN · IMAGES AUTO-DELETE</span>
      </div>
    </main>
  )
}

function EditablePill({ children }: { children: ReactNode }) {
  return <button className="editable-pill">{children}<span aria-hidden="true">✎</span></button>
}

function TasteCard({
  tag,
  tone,
  title,
  removable = false,
  children,
}: {
  tag: string
  tone: string
  title: string
  removable?: boolean
  children: ReactNode
}) {
  const [visible, setVisible] = useState(true)
  if (!visible) return null
  return (
    <section className="taste-card">
      <div className={`category-tag ${tone}`}>{tag}</div>
      {removable && <button className="remove" onClick={() => setVisible(false)} aria-label={`Remove ${title}`}>×</button>}
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function DataRow({ label, children }: { label: string; children: ReactNode }) {
  return <div className="data-row"><p className="field-label">{label}</p><div className="pill-row">{children}</div></div>
}

function MusicReceiptRow({ number, children }: { number: string; children: ReactNode }) {
  return (
    <button className="music-receipt-row">
      <span className="receipt-number">{number}</span>
      <span className="receipt-value">{children}</span>
      <span className="edit-mark" aria-hidden="true">✎</span>
    </button>
  )
}

function Review({ go }: { go: (route: Route) => void }) {
  const [school, setSchool] = useState('Barnard')
  const [year, setYear] = useState("'28")
  const [move, setMove] = useState('☕ Iced Coffee / Matcha')

  return (
    <main className="screen flow-screen review-screen">
      <BrandHeader onHome={() => go('/')} />
      <section className="page-intro">
        <p className="kicker">STEP 2 OF 2 · FINAL CHECK</p>
        <h1>Did we read<br /><em>you right?</em></h1>
        <p>Last chance to fix any typos before you’re locked in. Your sound does most of the heavy lifting on Jan 19.</p>
      </section>
      <div className="taste-stack">
        <TasteCard tag="01 · REQUIRED" tone="mint" title="Your Sound">
          <div className="music-summary">
            <button className="summary-pill">
              <span>TOP GENRE</span>
              <strong>Indie Folk <i aria-hidden="true">✎</i></strong>
            </button>
            <button className="summary-pill">
              <span>MINUTES LISTENED</span>
              <strong>48,210 mins <i aria-hidden="true">✎</i></strong>
            </button>
          </div>
          <div className="music-list">
            <p className="field-label">TOP 5 ARTISTS</p>
            {['Beach House', 'Nadin Amizah', 'Charli xcx', 'Clairo', 'Frank Ocean'].map((item, index) => (
              <MusicReceiptRow key={item} number={String(index + 1).padStart(2, '0')}>{item}</MusicReceiptRow>
            ))}
          </div>
          <div className="music-list">
            <p className="field-label">TOP 5 SONGS</p>
            {[
              'John Wayne — Cigarettes After Sex',
              'PPP — Beach House',
              'Bertaut — Nadin Amizah',
              'Sympathy is a knife — Charli xcx',
              'Bags — Clairo',
            ].map((item, index) => (
              <MusicReceiptRow key={item} number={String(index + 1).padStart(2, '0')}>{item}</MusicReceiptRow>
            ))}
          </div>
        </TasteCard>
        <TasteCard tag="02 · OPTIONAL" tone="peach" title="Your Beli" removable>
          <DataRow label="TOP SPOTS">
            {['Hungarian Pastry Shop', 'Thai Market', 'Koronet'].map((item) => <EditablePill key={item}>{item}</EditablePill>)}
          </DataRow>
          <DataRow label="DINING PERSONA"><EditablePill>Loyal Repeater · 64 Spots</EditablePill></DataRow>
        </TasteCard>
        <TasteCard tag="03 · OPTIONAL" tone="slate" title="Your Letterboxd" removable>
          <DataRow label="FOUR FAVORITES">
            {['Past Lives', 'Aftersun', 'Whiplash', 'La La Land'].map((item) => <EditablePill key={item}>{item}</EditablePill>)}
          </DataRow>
        </TasteCard>
        <TasteCard tag="04 · CAMPUS" tone="blue" title="Campus & Week 1 Move">
          <DataRow label="SCHOOL & YEAR">
            {['CC', 'Barnard', 'SEAS', 'GS', 'Grad'].map((item) => <button key={item} onClick={() => setSchool(item)} className={`choice ${school === item ? 'selected' : ''}`}>{item}</button>)}
            <span className="choice-divider" />
            {["'27", "'28", "'29", "'30"].map((item) => <button key={item} onClick={() => setYear(item)} className={`choice ${year === item ? 'selected' : ''}`}>{item}</button>)}
          </DataRow>
          <DataRow label="FIRST HANGOUT MOVE">
            {['☕ Iced Coffee / Matcha', '📚 Butler 301', '🍕 Koronet Slice', '🌳 Riverside Walk'].map((item) => <button key={item} onClick={() => setMove(item)} className={`choice ${move === item ? 'selected' : ''}`}>{item}</button>)}
          </DataRow>
        </TasteCard>
        <TasteCard tag="05 · SEALED" tone="yellow" title="If You Match on Jan 19">
          <label className="field-label" htmlFor="handle">WHERE CAN YOUR TWIN REACH YOU?</label>
          <input id="handle" placeholder="@yourhandle (IG or phone)" />
          <label className="field-label" htmlFor="note">LEAVE A NOTE FOR THEM (OPTIONAL)</label>
          <textarea id="note" placeholder="“we need to talk about that song”" />
          <p className="privacy-note">Sealed in the vault until Tuesday, Jan 19—only your one twin ever sees this.</p>
        </TasteCard>
      </div>
      <Button className="review-submit" onClick={() => go('/poster-preview')}>Lock Me In &amp; Make My Poster</Button>
    </main>
  )
}

function StoryPoster({ miniature = false }: { miniature?: boolean }) {
  return (
    <div className={`story-poster ${miniature ? 'story-poster--mini' : ''}`}>
      <div className="story-ticket">MORNINGSIDE HEIGHTS · JAN 19 DROP</div>
      <div className="poster-content">
        <p className="poster-kicker">CAMPUS-WIDE SEARCH NOTICE · NO. 0119</p>
        <h2>Have you seen<br />my <em>CU Twin?</em></h2>
        <span className="campus-tag">BARNARD '28 · 48,210 MINS LISTENED</span>
        <div className="receipt">
          <div><span>TOP 5 ARTISTS</span><b>1. Beach House · 2. Nadin Amizah · 3. Charli xcx · 4. Clairo · 5. Frank Ocean</b></div>
          <div><span>#1 ANTHEM</span><b>“John Wayne”<br />— Cigarettes After Sex</b></div>
          <div><span>TOP GENRE</span><b>Indie Folk</b></div>
          <div><span>GO-TO SPOT</span><b>Hungarian Pastry Shop<br /><small>(Beli Plated)</small></b></div>
          <div><span>4 FAVORITES</span><b>Past Lives, Aftersun,<br />Whiplash, La La Land</b></div>
          <div><span>WEEK 1 MOVE</span><b>☕ Iced coffee between classes</b></div>
        </div>
        <p className="poster-note">MATCHING ONE-ON-ONE, BASED ON THE RECEIPTS.</p>
      </div>
      <div className="tearoff">
        <span>FIND YOURS BEFORE JAN 18 AT</span>
        <strong>cutwin.app</strong>
      </div>
    </div>
  )
}

function PosterPreview({ go }: { go: (route: Route) => void }) {
  const [copied, setCopied] = useState(false)
  const savePoster = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><rect width="1080" height="1920" fill="#F6F3EC"/><text x="80" y="200" font-family="serif" font-size="82" fill="#121212">Have you seen my CU Twin?</text><text x="80" y="340" font-family="monospace" font-size="30" fill="#003865">BARNARD '28 · 48,210 MINS LISTENED</text><rect x="80" y="430" width="920" height="900" fill="white" stroke="#121212" stroke-width="5"/><text x="130" y="520" font-family="monospace" font-size="30">TOP 5 ARTISTS</text><text x="130" y="580" font-family="sans-serif" font-size="35"><tspan x="130">1. Beach House · 2. Nadin Amizah · 3. Charli xcx</tspan><tspan x="130" dy="48">4. Clairo · 5. Frank Ocean</tspan></text><text x="130" y="760" font-family="monospace" font-size="30">#1 ANTHEM</text><text x="130" y="820" font-family="sans-serif" font-size="40">“John Wayne” — Cigarettes After Sex</text><text x="130" y="965" font-family="monospace" font-size="30">TOP GENRE</text><text x="130" y="1025" font-family="sans-serif" font-size="44">Indie Folk</text><text x="80" y="1600" font-family="monospace" font-size="30">FIND YOURS BEFORE JAN 18 AT</text><text x="80" y="1730" font-family="sans-serif" font-weight="bold" font-size="100">cutwin.app</text></svg>`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    link.download = 'cu-twin-story.svg'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const copyLink = async () => {
    await navigator.clipboard?.writeText('https://cutwin.app')
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <main className="screen preview-screen">
      <BrandHeader onHome={() => go('/')} />
      <section className="page-intro preview-intro">
        <p className="kicker">YOU’RE OFFICIALLY IN</p>
        <h1>You’re in the<br /><em>Jan 19 pool.</em> <span aria-hidden="true">🎉</span></h1>
        <p>Post your flyer on your IG Story so your campus twin actually signs up before Jan 18.</p>
      </section>
      <div className="poster-stage">
        <span className="poster-tape">YOUR SEARCH NOTICE</span>
        <StoryPoster miniature />
      </div>
      <div className="preview-actions">
        <Button onClick={savePoster}>Save Story Card</Button>
        <Button secondary onClick={copyLink}>{copied ? 'Link Copied!' : 'Copy Link for GC'}</Button>
      </div>
    </main>
  )
}

function MatchDrop({ go }: { go: (route: Route) => void }) {
  const [copied, setCopied] = useState(false)
  return (
    <main className="screen drop-screen">
      <BrandHeader onHome={() => go('/')} />
      <div className="drop-ticket"><span>JAN 19 DROP</span><span>IT’S OFFICIAL · 10:00 AM</span></div>
      <section className="match-hero">
        <p className="kicker">ONE PERSON. UNCANNY OVERLAP.</p>
        <h1>See you, twin.<br /><em>(96% Match)</em></h1>
        <span className="compatibility">CC ’28 <b>×</b> BARNARD ’28</span>
      </section>
      <section className="connection-card paper-card">
        <div className="card-number">MATCH RECEIPT · #0418</div>
        <h2>What connects you</h2>
        <div className="connection-row"><span>SOUND</span><p>3 shared Top 5 artists (<strong>Beach House, Clairo, Frank Ocean</strong>) + Indie Folk.</p></div>
        <div className="connection-row"><span>FOOD</span><p>Both put <strong>Hungarian Pastry Shop</strong> on your Beli Plated.</p></div>
        <div className="connection-row"><span>MOVE</span><p>Both picked <strong>☕ Iced Coffee / Matcha</strong> for Week 1.</p></div>
      </section>
      <section className="sticky-note">
        <span>NOTE FROM YOUR TWIN</span>
        <blockquote>“we need to talk about that song — also down to grab coffee before 11am classes this week”</blockquote>
        <i>— sealed 01/17</i>
      </section>
      <section className="handoff-card">
        <p className="kicker">THE HANDOFF</p>
        <h2>@maya.in.nyc</h2>
        <Button onClick={() => { window.location.href = 'https://instagram.com/maya.in.nyc' }}>DM @maya.in.nyc on IG</Button>
        <Button secondary onClick={() => { navigator.clipboard?.writeText('Hey! Apparently we’re CU twins — coffee before class?'); setCopied(true) }}>
          {copied ? 'Opener Copied!' : 'Copy First-Message Opener'}
        </Button>
      </section>
      <p className="bottom-note">GO SAY HI. THE ALGORITHM HAS DONE ENOUGH.</p>
    </main>
  )
}

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromPath)

  useEffect(() => {
    const onPopState = () => setRoute(routeFromPath())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const go = (next: Route) => {
    window.history.pushState({}, '', next)
    setRoute(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      <div className="page-grain" />
      {route === '/' && <Landing go={go} />}
      {route === '/upload' && <Upload go={go} />}
      {route === '/review' && <Review go={go} />}
      {route === '/poster-preview' && <PosterPreview go={go} />}
      {route === '/drop' && <MatchDrop go={go} />}
    </div>
  )
}
