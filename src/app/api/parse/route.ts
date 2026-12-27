import { GoogleGenAI, Type } from '@google/genai'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '../../../lib/supabase-server'

export const runtime = 'nodejs'

const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/webp'])
const maxTotalBytes = 4 * 1024 * 1024

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    top_artists: { type: Type.ARRAY, items: { type: Type.STRING } },
    top_songs: { type: Type.ARRAY, items: { type: Type.STRING } },
    top_genre: { type: Type.STRING, nullable: true },
    minutes_listened: { type: Type.INTEGER, nullable: true },
    beli_spots: { type: Type.ARRAY, items: { type: Type.STRING } },
    letterboxd_favs: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['top_artists', 'top_songs', 'top_genre', 'minutes_listened', 'beli_spots', 'letterboxd_favs'],
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in before parsing screenshots.' }, { status: 401 })

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Screenshot parsing is not configured yet.' }, { status: 503 })

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Send screenshots as multipart form data.' }, { status: 400 })
  }

  const images = formData.getAll('images')
  if (images.length < 1 || images.length > 5 || images.some((entry) => !(entry instanceof File))) {
    return NextResponse.json({ error: 'Upload between 1 and 5 image files.' }, { status: 400 })
  }
  const files = images as File[]
  if (files.some((file) => !allowedTypes.has(file.type))) {
    return NextResponse.json({ error: 'Only PNG, JPEG, and WebP images are supported.' }, { status: 400 })
  }
  if (files.reduce((total, file) => total + file.size, 0) > maxTotalBytes) {
    return NextResponse.json({ error: 'Screenshots must total 4 MB or less.' }, { status: 413 })
  }

  try {
    const parts = await Promise.all(files.map(async (file) => ({
      inlineData: {
        mimeType: file.type,
        data: Buffer.from(await file.arrayBuffer()).toString('base64'),
      },
    })))
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [{
        role: 'user',
        parts: [
          {
            text: 'Extract all clearly visible Spotify Wrapped or Your Year in Music stats, Beli top spots/restaurants, and Letterboxd favorite movies from these screenshots. Do not infer missing information. Use empty arrays or null for categories not visible. Return only data matching the schema.',
          },
          ...parts,
        ],
      }],
      config: { responseMimeType: 'application/json', responseSchema },
    })
    const parsed: unknown = JSON.parse(response.text ?? '')
    if (!isParsedProfile(parsed)) throw new Error('Gemini returned an invalid profile shape.')
    return NextResponse.json(parsed)
  } catch {
    return NextResponse.json({ error: 'We could not parse those screenshots. Check the images and try again.' }, { status: 502 })
  }
}

function isParsedProfile(value: unknown): value is {
  top_artists: string[]
  top_songs: string[]
  top_genre: string | null
  minutes_listened: number | null
  beli_spots: string[]
  letterboxd_favs: string[]
} {
  if (!value || typeof value !== 'object') return false
  const profile = value as Record<string, unknown>
  return Array.isArray(profile.top_artists)
    && profile.top_artists.every((item) => typeof item === 'string')
    && Array.isArray(profile.top_songs)
    && profile.top_songs.every((item) => typeof item === 'string')
    && (typeof profile.top_genre === 'string' || profile.top_genre === null)
    && (typeof profile.minutes_listened === 'number' || profile.minutes_listened === null)
    && Array.isArray(profile.beli_spots)
    && profile.beli_spots.every((item) => typeof item === 'string')
    && Array.isArray(profile.letterboxd_favs)
    && profile.letterboxd_favs.every((item) => typeof item === 'string')
}