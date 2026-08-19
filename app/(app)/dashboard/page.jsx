'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { fmtDate, deadlineInfo, MOODS, MOOD_LABELS, isoToday } from '@/lib/utils'

export default function Dashboard() {
  const [data, setData] = useState({ projects: [], logs: [], milestones: [] })
  const [loading, setLoading] = useState(true)
  const [greeting, setGreeting] = useState('day')

  useEffect(() => {
    const h = new Date().getHours()
    setGreeting(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening')
    loadData()
  }, [])

  async function loadData() {
    const supabase = createClient()
    const [p, l, m] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('logs').select('*').order('created_at', { ascending: false }),
      supabase.from('milestones').select('*'),
    ])
    setData({ projects: p.data || [], logs: l.data || [], milestones: m.data || [] })
    setLoading(false)
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}><div className="spinner" style={{ width: 32, height: 32 }}></div></div>

  const today = isoToday()
  const active = data.projects.filter(p => p.progress < 100)
  const done = data.projects.filter(p => p.progress >= 100)
  const todayLogs = data.logs.filter(l => l.log_date === today)
  const recentMoods = data.logs.filter(l => l.mood).slice(0, 10)
  const avgMood = recentMoods.length ? recentMoods.reduce((a, l) => a + l.mood, 0) / recentMoods.length : null

  // Streak
  let streak = 0
  const logDates = new Set(data.logs.map(l => l.log_date))
  let d = new Date(); d.setHours(0, 0, 0, 0)
  while (logDates.has(d.toISOString().split('T')[0])) { streak++; d.setDate(d.getDate() - 1) }

  // 7-day mood
  const days = []
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(); dt.setDate(dt.getDate() - i)
    days.push({ iso: dt.toISOString().split('T')[0], lbl: dt.toLocaleDateString('en', { weekday: 'short' }) })
  }
  const dayMoods = days.map(({ iso, lbl }) => {
    const dl = data.logs.filter(l => l.log_date === iso && l.mood)
    return { lbl, val: dl.length ? dl.reduce((a, l) => a + l.mood, 0) / dl.length : 0 }
  })
  const moodColors = { 0: 'var(--surface3)', 1: '#f87171', 2: '#f59e0b', 3: '#8b5cf6', 4: '#10b981', 5: '#10b981' }

  const motivations = [
    'Keep up the great work!', 'Every log counts ✨', 'Progress is progress, no matter how small 🌱',
    'Showing up consistently is a superpower 🚀', "You're doing amazing — keep going!",
  ]

  return (
    <>
      <div className="page-header">
        <div className="page-title">Good {greeting}, Disha! 👋</div>
        <div className="page-sub">{motivations[new Date().getDay() % motivations.length]}</div>
      </div>

      {/* Did you log today? */}
      {todayLogs.length === 0 && (
        <div className="card card-gradient" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>📝 You haven't logged today yet</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3 }}>Take 2 minutes to capture your progress.</div>
          </div>
          <Link href="/log" className="btn btn-primary">Log Now →</Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: 'var(--primary-light)' }}>📁</div>
          <div><div className="stat-val">{active.length}</div><div className="stat-lbl">Active Projects</div></div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-light)' }}>✅</div>
          <div><div className="stat-val">{done.length}</div><div className="stat-lbl">Completed</div></div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: 'var(--warning-light)' }}>📝</div>
          <div><div className="stat-val">{todayLogs.length}</div><div className="stat-lbl">Logs Today</div></div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: 'rgba(251,191,36,0.12)' }}>🔥</div>
          <div><div className="stat-val">{streak}</div><div className="stat-lbl">Day Streak</div></div>
        </div>
      </div>

      <div className="grid g2">
        {/* Active Projects */}
        <div className="card">
          <div className="sec-header">
            <div className="sec-title">🚀 Active Projects</div>
            <Link href="/projects" className="btn btn-ghost btn-sm">See all →</Link>
          </div>
          {active.length === 0
            ? <div className="empty" style={{ padding: '20px 0' }}><div className="empty-ico">📁</div><div className="empty-title">No active projects</div><Link href="/projects" className="btn btn-primary btn-sm">+ Add one</Link></div>
            : active.slice(0, 4).map(p => {
                const dl = p.deadline ? deadlineInfo(p.deadline) : null
                return (
                  <div key={p.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className="dot" style={{ background: p.color }}></span>
                      <span style={{ fontSize: 13, fontWeight: 700, flex: 1 }}>{p.name}</span>
                      {dl && <span className={`pill pill-${dl.cls}`}>{dl.label}</span>}
                    </div>
                    <div className="prog-bar"><div className="prog-fill" style={{ width: `${p.progress}%`, background: p.color }}></div></div>
                    <div style={{ fontSize: 10.5, color: 'var(--text2)', marginTop: 3 }}>{p.progress}% complete</div>
                  </div>
                )
              })
          }
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="sec-header"><div className="sec-title">⚡ Recent Activity</div></div>
          {data.logs.length === 0
            ? <div className="empty" style={{ padding: '20px 0' }}><div className="empty-ico">📝</div><div className="empty-title">No logs yet</div><Link href="/log" className="btn btn-primary btn-sm">Log now</Link></div>
            : data.logs.slice(0, 5).map(log => {
                const proj = data.projects.find(p => p.id === log.project_id)
                return (
                  <div key={log.id} className="act-item">
                    <div className="act-emoji">{log.mood ? MOODS[log.mood] : '📝'}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="act-text">{log.completed_work?.substring(0, 75)}{log.completed_work?.length > 75 ? '…' : ''}</div>
                      <div className="act-time">{proj?.name || '?'} · {fmtDate(log.log_date)}</div>
                    </div>
                  </div>
                )
              })
          }
        </div>
      </div>

      <div className="grid g2" style={{ marginTop: 16 }}>
        {/* Upcoming deadlines */}
        <div className="card">
          <div className="sec-header"><div className="sec-title">📅 Upcoming Deadlines</div></div>
          {active.filter(p => p.deadline).length === 0
            ? <div style={{ color: 'var(--text2)', fontSize: 13, padding: '12px 0' }}>No upcoming deadlines 🎉</div>
            : active.filter(p => p.deadline).sort((a, b) => new Date(a.deadline) - new Date(b.deadline)).slice(0, 5).map(p => {
                const dl = deadlineInfo(p.deadline)
                return (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="dot" style={{ background: p.color }}></span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--text2)' }}>{p.progress}% done</div>
                      </div>
                    </div>
                    <span className={`pill pill-${dl.cls}`}>{dl.label}</span>
                  </div>
                )
              })
          }
        </div>

        {/* Mood chart */}
        <div className="card">
          <div className="sec-header"><div className="sec-title">😊 Mood This Week</div></div>
          <div className="mini-chart">
            {dayMoods.map(({ lbl, val }) => (
              <div key={lbl} className="mini-bar-wrap">
                <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', width: '100%' }}>
                  <div className="mini-bar" style={{ height: `${val ? (val / 5 * 100) : 0}%`, background: moodColors[Math.round(val)] || 'var(--surface3)', width: '100%' }} title={val ? `${MOODS[Math.round(val)]} ${MOOD_LABELS[Math.round(val)]}` : 'No data'}></div>
                </div>
                <span className="mini-lbl">{lbl}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text2)', textAlign: 'center', marginTop: 10 }}>
            {avgMood ? `All-time avg: ${MOODS[Math.round(avgMood)]} ${avgMood.toFixed(1)}/5` : 'Log your mood to see trends'}
          </div>
        </div>
      </div>
    </>
  )
}
