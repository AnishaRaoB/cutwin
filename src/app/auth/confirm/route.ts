import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '../../../lib/supabase-server'

const allowedOtpTypes = new Set(['signup', 'magiclink'])

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const tokenHash = requestUrl.searchParams.get('token_hash')
  const otpType = requestUrl.searchParams.get('type')

  if (!tokenHash || !otpType || !allowedOtpTypes.has(otpType)) {
    return NextResponse.redirect(new URL('/?authError=1', requestUrl))
  }

  const supabase = await createServerSupabaseClient()
  const { data, error: verifyError } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: otpType as 'signup' | 'magiclink',
  })
  if (verifyError || !data.user) {
    return NextResponse.redirect(new URL('/?authError=1', requestUrl))
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', data.user.id)
    .maybeSingle()
  if (profileError) return NextResponse.redirect(new URL('/?authError=profile', requestUrl))

  return NextResponse.redirect(new URL(profile ? '/locked-in' : '/upload', requestUrl))
}