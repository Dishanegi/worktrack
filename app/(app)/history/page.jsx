'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { fmtDate, MOODS } from '@/lib/utils'

function toast(msg, icon = '✅') {
  window.dispatchEvent(new CustomEvent('wt-toast', { detail: { msg, icon } }))
}

export default function History() {
  const [logs, setLogs] = useState([])
  const [projects, setProjects] = useState([])
  const [filterPid, setFilterPid] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const s = createClient()
    const [l, p] = await Promise.all([
      s.from('logs').select('*').order('log_date', { ascending: false }).order('created_at', { ascending: false }),
      s.from('projects').select('id,name,color').order('name'),
    ])
    setLogs(l.data || [])
    setProjects(p.data || [])
    setLoading(false)
  }

  async function del(id) {
    if (!confirm('Delete this log entry?')) return
    const s = createClient()
    await s.from('logs').delete().eq('id', id)
    toast('Log deleted', '🗑️'); load()
  }

  const filtered = filterPid ? logs.filter(l => l.project_id === filterPid) : logs

  // Group by date
  const byDate = {}
  filtered.forEach(l => {
    if (!byDate[l.log_date]) byDate[l.log_date] = []
    byDate[l.log_date].push(l)
  })
  const dates = Object.keys(byDate).sort((a, b) => b.localeCompare(a))

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}><div className="spinner" style={{ width: 32, height: 32 }}></div></div>

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div><div className="page-title">All Logs</div><div className="page-sub">Your complete work history.</div></div>
          <select className="form-input" style={{ width: 200 }} value={filterPid} onChange={e => setFilterPid(e.target.value)}>
            <option value="">All projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <div className="empty-ico">📋</div>
          <div className="empty-title">No logs yet</div>
          <div className="empty-sub">Start logging your daily updates!</div>
          <a href="/log" className="btn btn-primary">+ Log Update</a>
        </div>
      ) : (
        <div className="card">
          {dates.map((date, di) => (
            <div key={date}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--text2)', padding: '10px 0 4px' }}>
                {fmtDate(date)} <span style={{ color: 'var(--text3)', fontWeight: 500 }}>· {byDate[date].length} log{byDate[date].length !== 1 ? 's' : ''}</span>
              </div>
              {byDate[date].map(log => {
                const proj = projects.find(p => p.id === log.project_id)
                const col = proj?.color || '#8b5cf6'
                return (
                  <div key={log.id} className="log-item">
                    <div className="log-dot" style={{ background: col }}></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="log-meta">
                        <span className="log-tag" style={{ background: `${col}22`, color: col }}>{proj?.name || 'Unknown'}</span>
                        {log.mood && <span title={`Mood`}>{MOODS[log.mood]}</span>}
                        {log.progress > 0 && <span>→ {log.progress}%</span>}
                        <span>{new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="log-text">{log.completed_work}</div>
                      {log.notes && <div className="log-note">💬 {log.notes}</div>}
                    </div>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => del(log.id)} title="Delete">✕</button>
                  </div>
                )
              })}
              {di < dates.length - 1 && <div className="divider" />}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
