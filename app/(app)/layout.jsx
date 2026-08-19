'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const NAV = [
  { href: '/dashboard', icon: '🏠', label: 'Dashboard', section: 'Overview' },
  { href: '/projects',  icon: '📁', label: 'Projects',  section: 'Work' },
  { href: '/log',       icon: '📝', label: 'Log Update', section: null },
  { href: '/milestones',icon: '🎯', label: 'Milestones', section: null },
  { href: '/history',   icon: '🕐', label: 'All Logs',   section: 'History' },
  { href: '/settings',  icon: '⚙️', label: 'Settings',   section: null },
]

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/projects': 'Projects',
  '/log': 'Log Update',
  '/milestones': 'Milestones',
  '/history': 'All Logs',
  '/settings': 'Settings',
}

const GREETINGS = ['morning','afternoon','evening']

export default function AppLayout({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [toasts, setToasts] = useState([])
  const [greeting, setGreeting] = useState('day')

  useEffect(() => {
    const h = new Date().getHours()
    setGreeting(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening')
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  const showToast = useCallback((msg, icon = '✅') => {
    const id = Date.now()
    setToasts(t => [...t, { id, msg, icon }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000)
  }, [])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const title = PAGE_TITLES[pathname] || 'WorkTrack'

  // Expose toast globally via a simple event system
  useEffect(() => {
    const handler = (e) => showToast(e.detail.msg, e.detail.icon)
    window.addEventListener('wt-toast', handler)
    return () => window.removeEventListener('wt-toast', handler)
  }, [showToast])

  return (
    <div className="app-shell">
      {/* Sidebar overlay on mobile */}
      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 99 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">✦ WorkTrack</div>
          <div className="brand-sub">Personal progress journal</div>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((item, i) => {
            const prev = i > 0 ? NAV[i - 1] : null
            return (
              <div key={item.href}>
                {item.section && (
                  <div className="nav-section">{item.section}</div>
                )}
                <Link
                  href={item.href}
                  className={`nav-item${pathname === item.href ? ' active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </Link>
              </div>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <button className="btn btn-ghost btn-sm" style={{ width: '100%' }} onClick={signOut}>
            👋 Sign out
          </button>
          <div className="user-email">{user?.email}</div>
        </div>
      </aside>

      {/* Main */}
      <div className="main">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="ham" onClick={() => setSidebarOpen(s => !s)}>☰</button>
            <span className="topbar-title">{title}</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-date">{dateStr}</span>
            <Link href="/log" className="btn btn-primary btn-sm">+ Log Update</Link>
          </div>
        </header>

        <div className="page">
          {children}
        </div>
      </div>

      {/* Toasts */}
      <div className="toast-box">
        {toasts.map(t => (
          <div key={t.id} className="toast show">
            <span>{t.icon}</span><span>{t.msg}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
