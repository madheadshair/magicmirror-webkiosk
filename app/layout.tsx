import './globals.css'
import { Montserrat, Playfair_Display } from 'next/font/google'
import type { Metadata } from 'next'

const montserrat = Montserrat({ subsets: ['latin'], variable: '--font-montserrat' })
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' })

export const metadata: Metadata = {
  title: 'MadHeads Web Kiosk',
  description: 'Fullscreen kiosk shell for MadHeads',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={montserrat.variable + ' ' + playfair.variable}>
      <body>{children}</body>
    </html>
  )
}
