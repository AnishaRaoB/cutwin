'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../lib/supabase'

type ParsedProfile = {
  top_artists: string[]
  top_songs: string[]
  top_genre: string | null
  minutes_listened: number | null
  beli_spots: string[]
  letterboxd_favs: string[]
}

const emptyProfile: ParsedProfile = {
  top_artists: [],
  top_songs: [],
  top_genre: null,
  minutes_listened: null,
  beli_spots: [],
  letterboxd_favs: [],
}

function listValue(value: string) {
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

export default function ReviewForm() {
  const router = useRouter()
  const [profile, setProfile] = useState<ParsedProfile | null>(null)
  const [school, setSchool] = useState('')
  const [gradYear, setGradYear] = useState('')
  const [hangoutVibe, setHangoutVibe] = useState('')
  const [igHandle, setIgHandle] = useState('')
  const [noteForTwin, setNoteForTwin] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const stored = sessionStorage.getItem('cutwin_parsed_profile')
    if (!stored) {
      router.replace('/upload')
      return
    }
    try {
      setProfile({ ...emptyProfile, ...JSON.parse(stored) as Partial<ParsedProfile> })
    } catch {
      sessionStorage.removeItem('cutwin_parsed_profile')
      router.replace('/upload')
    }
  }, [router])

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile || busy) return
    setBusy(true)
    setMessage('')

    try {
      const supabase = createClient()
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!user?.email) {
        router.replace('/')
        return
      }

      const { error } = await supabase.from('profiles').insert({
        id: user.id,
        email: user.email,
        school,
        grad_year: gradYear,
        top_artists: profile.top_artists,
        top_songs: profile.top_songs,
        top_genre: profile.top_genre,
        minutes_listened: profile.minutes_listened,
        beli_spots: profile.beli_spots,
        letterboxd_favs: profile.letterboxd_favs,
        hangout_vibe: hangoutVibe,
        ig_handle: igHandle,
        note_for_twin: noteForTwin,
      })
      if (error?.code === '23505') {
        router.replace('/locked-in')
        return
      }
      if (error) throw error

      sessionStorage.removeItem('cutwin_parsed_profile')
      router.replace('/locked-in')
    } catch {
      setMessage('We could not save your profile. Check your connection and try again.')
      setBusy(false)
    }
  }

  if (!profile) {
    return <main className="screen flow-screen"><p className="page-intro">Loading your parsed details…</p></main>
  }

  return (
    <main className="screen flow-screen review-screen">
      <header className="brand-header">
        <a className="wordmark" href="/" aria-label="CU Twin home">CU TWIN</a>
        <span className="edition">FINAL CHECK</span>
      </header>
      <section className="page-intro">
        <p className="kicker">STEP 2 OF 2 · FINAL CHECK</p>
        <h1>Did we read<br /><em>you right?</em></h1>
        <p>Edit the extracted details before your one-time profile submission.</p>
      </section>
      <form className="paper-card onboarding-form profile-form" onSubmit={submitProfile}>
        <label className="field-label" htmlFor="top-artists">TOP ARTISTS · SEPARATE WITH COMMAS</label>
        <textarea id="top-artists" value={profile.top_artists.join(', ')} onChange={(event) => setProfile({ ...profile, top_artists: listValue(event.target.value) })} />
        <label className="field-label" htmlFor="top-songs">TOP SONGS · SEPARATE WITH COMMAS</label>
        <textarea id="top-songs" value={profile.top_songs.join(', ')} onChange={(event) => setProfile({ ...profile, top_songs: listValue(event.target.value) })} />
        <label className="field-label" htmlFor="top-genre">TOP GENRE</label>
        <input id="top-genre" value={profile.top_genre ?? ''} onChange={(event) => setProfile({ ...profile, top_genre: event.target.value || null })} />
        <label className="field-label" htmlFor="minutes-listened">MINUTES LISTENED</label>
        <input id="minutes-listened" type="number" min="0" step="1" value={profile.minutes_listened ?? ''} onChange={(event) => setProfile({ ...profile, minutes_listened: event.target.value ? Number(event.target.value) : null })} />
        <label className="field-label" htmlFor="beli-spots">BELI SPOTS · SEPARATE WITH COMMAS</label>
        <textarea id="beli-spots" value={profile.beli_spots.join(', ')} onChange={(event) => setProfile({ ...profile, beli_spots: listValue(event.target.value) })} />
        <label className="field-label" htmlFor="letterboxd-favs">LETTERBOXD FAVORITES · SEPARATE WITH COMMAS</label>
        <textarea id="letterboxd-favs" value={profile.letterboxd_favs.join(', ')} onChange={(event) => setProfile({ ...profile, letterboxd_favs: listValue(event.target.value) })} />
        <label className="field-label" htmlFor="school">SCHOOL</label>
        <select id="school" required value={school} onChange={(event) => setSchool(event.target.value)}>
          <option value="" disabled>Select your school</option>
          <option value="Columbia">Columbia</option>
          <option value="Barnard">Barnard</option>
        </select>
        <label className="field-label" htmlFor="grad-year">GRADUATION YEAR</label>
        <input id="grad-year" required value={gradYear} onChange={(event) => setGradYear(event.target.value)} placeholder="2028" />
        <label className="field-label" htmlFor="hangout-vibe">FIRST HANGOUT VIBE</label>
        <input id="hangout-vibe" required value={hangoutVibe} onChange={(event) => setHangoutVibe(event.target.value)} placeholder="Coffee, a walk, a movie…" />
        <label className="field-label" htmlFor="ig-handle">INSTAGRAM HANDLE</label>
        <input id="ig-handle" value={igHandle} onChange={(event) => setIgHandle(event.target.value)} placeholder="@yourhandle" />
        <label className="field-label" htmlFor="note-for-twin">NOTE FOR YOUR TWIN · OPTIONAL</label>
        <textarea id="note-for-twin" value={noteForTwin} onChange={(event) => setNoteForTwin(event.target.value)} />
        {message && <p className="form-message" role="alert">{message}</p>}
        <button className="button" type="submit" disabled={busy}>
          <span>{busy ? 'Saving profile…' : 'Lock Me In'}</span><span aria-hidden="true">→</span>
        </button>
        <p className="microcopy">Profiles can only be submitted once. Review every field before continuing.</p>
      </form>
    </main>
  )
}