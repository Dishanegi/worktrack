'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

function toast(msg, icon = '✅') {
  window.dispatchEvent(new CustomEvent('wt-toast', { detail: { msg, icon } }))
}

export default function Settings() {
  const [profile, setProfile] = useState({ name: '', reminder_enabled: false, reminder_time: '18:00', reminder_email: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [user, setUser] = useState(null)
  const [testSending, setTestSending] = useState(false)
  const [stats, setStats] = useState({ projects: 0, logs: 0, milestones: 0 })

  useEffect(() => { load() }, [])

  async function load() {
    const s = createClient()
    const { data: { user } } = await s.auth.getUser()
    setUser(user)
    const [prof, proj, logs, ms] = await Promise.all([
      s.from('profiles').select('*').eq('id', user.id).single(),
      s.from('projects').select('id', { count: 'exact', head: true }),
      s.from('logs').select('id', { count: 'exact', head: true }),
      s.from('milestones').select('id', { count: 'exact', head: true }),
    ])
    if (prof.data) setProfile(prof.data)
    else setProfile(p => ({ ...p, reminder_email: user.email }))
    setStats({ projects: proj.count || 0, logs: logs.count || 0, milestones: ms.count || 0 })
    setLoading(false)
  }

  async function save() {
    setSaving(true)
    const s = createClient()
    const { error } = await s.from('profiles').upsert({
      id: user.id,
      name: profile.name,
      reminder_enabled: profile.reminder_enabled,
      reminder_time: profile.reminder_time,
      reminder_email: profile.reminder_email || user.email,
      email: user.email,
    })
    setSaving(false)
    if (error) toast('Error saving: ' + error.message, '❌')
    else toast('Settings saved! ✅')
  }

  async function exportData() {
    const s = createClient()
    const [p, l, m] = await Promise.all([
      s.from('projects').select('*'),
      s.from('logs').select('*'),
      s.from('milestones').select('*'),
    ])
    const data = { exportedAt: new Date().toISOString(), projects: p.data, logs: l.data, milestones: m.data }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `worktrack-export-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    toast('Data exported! 📁')
  }

  async function signOut() {
    const s = createClient()
    await s.auth.signOut()
    window.location.href = '/login'
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}><div className="spinner" style={{ width: 32, height: 32 }}></div></div>

  return (
    <>
      <div className="page-header">
        <div className="page-title">⚙️ Settings</div>
        <div className="page-sub">Manage your profile and reminder preferences.</div>
      </div>

      {/* Profile */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 10 }}>Profile</div>
        <div className="settings-section">
          <div className="settings-row">
            <div><div className="settings-label">Your Name</div><div className="settings-sub">Used in reminder emails</div></div>
            <input className="form-input" style={{ width: 220 }} placeholder="Disha" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Signed in as</div><div className="settings-sub">{user?.email}</div></div>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </div>

      {/* Reminders */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 10 }}>Email Reminders</div>
        <div className="settings-section">
          <div className="settings-row">
            <div>
              <div className="settings-label">Daily reminder</div>
              <div className="settings-sub">Get an email if you haven't logged by reminder time</div>
            </div>
            <label className="tog">
              <input type="checkbox" checked={profile.reminder_enabled} onChange={e => setProfile(p => ({ ...p, reminder_enabled: e.target.checked }))} />
              <span className="tog-track"></span>
            </label>
          </div>

          {profile.reminder_enabled && (
            <>
              <div className="settings-row">
                <div><div className="settings-label">Reminder time</div><div className="settings-sub">We'll send the email after this time if no log found</div></div>
                <input type="time" className="form-input" style={{ width: 130 }} value={profile.reminder_time} onChange={e => setProfile(p => ({ ...p, reminder_time: e.target.value }))} />
              </div>
              <div className="settings-row">
                <div><div className="settings-label">Send to</div><div className="settings-sub">The email address for reminders</div></div>
                <input type="email" className="form-input" style={{ width: 240 }} value={profile.reminder_email} onChange={e => setProfile(p => ({ ...p, reminder_email: e.target.value }))} />
              </div>
            </>
          )}
        </div>

        <div style={{ marginTop: 10, padding: '12px 16px', background: 'var(--primary-light)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.6 }}>
          💡 Reminders run daily at 6pm UTC. If you haven't logged by your set time, you'll get a friendly nudge to your inbox. Your day-streak is shown in the email too!
        </div>
      </div>

      {/* Save */}
      <button className="btn btn-primary" onClick={save} disabled={saving} style={{ marginBottom: 28 }}>
        {saving ? <><span className="spinner"></span> Saving…</> : '💾 Save Settings'}
      </button>

      {/* Stats */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 10 }}>Your Data</div>
        <div className="grid g3">
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--primary)' }}>{stats.projects}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>Projects</div>
          </div>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--success)' }}>{stats.logs}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>Log Entries</div>
          </div>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--warning)' }}>{stats.milestones}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>Milestones</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={exportData}>⬇ Export all data (JSON)</button>
      </div>
    </>
  )
}
