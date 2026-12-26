import type { Metadata } from 'next'
import { Inter, Newsreader, Schibsted_Grotesk } from 'next/font/google'
import { AppAuthProvider } from '@/providers/auth-provider'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
})

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  weight: ['400', '500'],
  style: ['normal', 'italic'],
})

const schibstedGrotesk = Schibsted_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
})

// Amplify answers Next's page-data (RSC) requests for prebuilt pages with static HTML,
// so render every page per request instead.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: {
    default: 'Capifort — AI Operating System for Enterprise Intelligence',
    template: '%s — Capifort',
  },
  description: 'Capifort connects every source of your organizational knowledge and helps your team search, reason, automate, and execute with confidence.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable} ${schibstedGrotesk.variable}`}>
      <body className="font-sans antialiased text-slate-900 bg-white">
        <AppAuthProvider>{children}</AppAuthProvider>
      </body>
    </html>
  )
}
