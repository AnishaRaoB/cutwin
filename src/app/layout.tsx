import type { Metadata } from 'next'
import '../index.css'

export const metadata: Metadata = {
  title: 'CU Twin | See you, twin.',
  description: 'Find your actual twin in Morningside Heights.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}