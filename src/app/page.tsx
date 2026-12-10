import { redirect } from 'next/navigation'
import App from '../App'
import { createServerSupabaseClient } from '../lib/supabase-server'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle()
    if (error) {
      const recursivePolicy = error.code === '42P17'
      return (
        <div className="app-shell">
          <div className="page-grain" />
          <main className="screen flow-screen">
            <header className="brand-header"><a className="wordmark" href="/">CU TWIN</a><span className="edition">ACCOUNT CHECK</span></header>
            <section className="page-intro">
              <p className="kicker">SIGN-IN WORKED · PROFILE CHECK FAILED</p>
              <h1>One quick<br /><em>database fix.</em></h1>
              <p>Your email is verified, but CU Twin could not check whether you already submitted a profile.</p>
              {recursivePolicy ? (
                <p>Supabase returned error 42P17, which usually means the SELECT policy on <code>public.profiles</code> queries that same table recursively. In Supabase, check Database → Policies → profiles. The own-profile rule should allow rows where <code>auth.uid() = id</code> without a subquery back into <code>profiles</code>.</p>
              ) : (
                <p>Supabase could not read your profile. Check the <code>public.profiles</code> SELECT policy and try again after it is fixed.</p>
              )}
            </section>
          </main>
        </div>
      )
    }
    redirect(profile ? '/locked-in' : '/upload')
  }

  return <App />
}