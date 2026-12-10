import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '../../lib/supabase-server'

export const dynamic = 'force-dynamic'

export default async function LockedInPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('school, grad_year, top_artists, top_songs, top_genre, minutes_listened, beli_spots, letterboxd_favs, hangout_vibe, ig_handle, note_for_twin')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw error
  if (!profile) redirect('/upload')

  const details = [
    ['School and year', [profile.school, profile.grad_year].filter(Boolean).join(' · ') || 'Not added'],
    ['Top artists', profile.top_artists?.join(', ') || 'Not added'],
    ['Top songs', profile.top_songs?.join(', ') || 'Not added'],
    ['Top genre', profile.top_genre || 'Not added'],
    ['Minutes listened', profile.minutes_listened === null ? 'Not added' : `${profile.minutes_listened} minutes`],
    ['Beli spots', profile.beli_spots?.join(', ') || 'Not added'],
    ['Letterboxd favorites', profile.letterboxd_favs?.join(', ') || 'Not added'],
    ['Hangout vibe', profile.hangout_vibe || 'Not added'],
    ['Instagram', profile.ig_handle || 'Not added'],
    ['Note for your twin', profile.note_for_twin || 'Not added'],
  ]

  return (
    <div className="app-shell">
      <div className="page-grain" />
      <main className="screen flow-screen">
        <header className="brand-header"><a className="wordmark" href="/">CU TWIN</a><span className="edition">CAMPUS CHECK-IN</span></header>
        <section className="page-intro">
          <p className="kicker">PROFILE SUBMITTED</p>
          <h1>You’re <em>locked in.</em></h1>
          <p>Your profile is saved. This friends-only prototype collects profiles; matching and match reveals are not live yet.</p>
        </section>
        <section className="taste-card saved-profile">
          <div className="category-tag mint">YOUR PROFILE</div>
          <h2>What you shared</h2>
          <dl className="profile-receipt">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  )
}