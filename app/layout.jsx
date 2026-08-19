import './globals.css'

export const metadata = {
  title: 'WorkTrack — Personal Progress Journal',
  description: 'Track your work, mood, deadlines, and milestones.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
