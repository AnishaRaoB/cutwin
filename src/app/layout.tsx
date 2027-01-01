import type { Metadata } from 'next'
import { Instrument_Serif, Plus_Jakarta_Sans, Space_Mono } from 'next/font/google'
import '../index.css'

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
})

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
})

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'CU Twin | See you, twin.',
  description: 'Find your actual twin in Morningside Heights.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${instrumentSerif.variable} ${plusJakartaSans.variable} ${spaceMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}