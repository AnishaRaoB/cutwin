import { redirect } from 'next/navigation'
import ReviewForm from '../../components/ReviewForm'
import { createServerSupabaseClient } from '../../lib/supabase-server'

export const dynamic = 'force-dynamic'

export default async function ReviewPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw error
  if (profile) redirect('/locked-in')

  return <div className="app-shell"><div className="page-grain" /><ReviewForm /></div>
}