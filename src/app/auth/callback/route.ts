import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '../../../lib/supabase-server'

export async function GET(request: Request) {
  const callbackUrl = new URL(request.url)
  const code = callbackUrl.searchParams.get('code')
  if (!code) return NextResponse.redirect(new URL('/?authError=1', callbackUrl))

  const supabase = await createServerSupabaseClient()
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
  if (exchangeError) return NextResponse.redirect(new URL('/?authError=1', callbackUrl))

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return NextResponse.redirect(new URL('/?authError=1', callbackUrl))

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()
  if (profileError) return NextResponse.redirect(new URL('/?authError=1', callbackUrl))

  return NextResponse.redirect(new URL(profile ? '/locked-in' : '/upload', callbackUrl))
}