'use client'

import { useEffect, useState } from 'react'
import { createClient } from '../lib/supabase'

export default function SignupCounter() {
  const [signupCount, setSignupCount] = useState<number | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let active = true

    async function loadSignupCount() {
      try {
        const { data, error } = await createClient().rpc('get_signup_count')
        if (error) throw error
        if (active && typeof data === 'number') setSignupCount(data)
        else if (active) setUnavailable(true)
      } catch {
        if (active) setUnavailable(true)
      }
    }

    void loadSignupCount()
    return () => {
      active = false
    }
  }, [])

  const label = signupCount === null
    ? unavailable ? 'Signup count unavailable' : 'Counting Columbia & Barnard students…'
    : `${signupCount} Columbia & Barnard students locked in`

  return <span aria-live="polite">{label}</span>
}