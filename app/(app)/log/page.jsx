'use client'
import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MOODS, MOOD_LABELS, isoToday } from '@/lib/utils'

function toast(msg, icon = '✅') {
  window.dispatchEvent(new CustomEvent('wt-toast', { detail: { msg, icon } }))
}

export default function LogUpdate() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [projects, setProjects] = useState([])
  const [form, setForm] = useState({ pid: '', date: isoToday(), done: '', mood: null, progress: 0, notes: '' })
  const [saving, setSaving] = useState(false)
  const [currentProject, setCurrentProject] = useState(null)

  useEffect(() => {
    loadProjects()
  }, [])

  async function loadProjects() {
    const s = createClient()
    const { data } = await s.from('projects').select('*').order('name')
    setProjects(data || [])
    const pidParam = searchParams.get('pid')
    if (pidParam) {
      const proj = data?.find(p => p.id === pidParam)
      if (proj) { setForm(f => ({ ...f, pid: pidParam, progress: proj.progress })); setCurrentProject(proj) }
    }
  }

  function handleProjectChange(pid) {
    const proj = projects.find(p => p.id === pid)
    setCurrentProject(proj || null)
    setForm(f => ({ ...f, pid, progress: proj?.progress || 0 }))
  }

  async function save() {
    if (!form.pid) { toast('Please select a project', '⚠️'); return }
    if (!form.done.trim()) { toast('Please describe what you completed', '⚠️'); return }
    setSaving(true)
    const s = createClient()
    const { data: { user } } = await s.auth.getUser()
    await s.from('logs').insert({
      user_id: user.id, project_id: form.pid, log_date: form.date,
      completed_work: form.done.trim(), mood: form.mood,
      notes: form.notes.trim() || null, progress: form.progress,
    })
    if (form.progress > 0 && currentProject) {
      const newProg = Math.max(currentProject.progress, form.progress)
      await s.from('projects').update({ progress: newProg }).eq('id', form.pid)
    }
    setSaving(false)
    toast('Update logged! 🎉', '✅')
    setForm({ pid: '', date: isoToday(), done: '', mood: null, progress: 0, notes: '' })
    setCurrentProject(null)
    router.push('/history')
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title">📝 Log Update</div>
        <div className="page-sub">Record what you accomplished and how you're feeling.</div>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        <div className="form-group">
          <label className="form-label">Project *</label>
          {projects.length === 0
            ? <div style={{ fontSize: 13, color: 'var(--text2)', padding: '10px 0' }}>No projects yet. <a href="/projects" style={{ color: 'var(--primary)' }}>Add one first →</a></div>
            : <select className="form-input" value={form.pid} onChange={e => handleProjectChange(e.target.value)}>
                <option value="">— Select a project —</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
          }
        </div>

        {currentProject && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--surface2)', borderRadius: 8, marginBottom: 16 }}>
            <div className="dot" style={{ background: currentProject.color }}></div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{currentProject.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 1 }}>Currently at {currentProject.progress}% · {currentProject.priority} priority</div>
            </div>
            <div className="prog-bar" style={{ width: 60 }}>
              <div className="prog-fill" style={{ width: `${currentProject.progress}%`, background: currentProject.color }}></div>
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Date</label>
          <input type="date" className="form-input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
        </div>

        <div className="form-group">
          <label className="form-label">What did you complete today? *</label>
          <textarea
            className="form-input form-textarea" style={{ minHeight: 100 }}
            placeholder="Describe what you worked on and accomplished…"
            value={form.done}
            onChange={e => setForm(f => ({ ...f, done: e.target.value }))}
          />
        </div>

        <div className="form-group">
          <label className="form-label">How are you feeling?</label>
          <div className="mood-grid">
            {[1, 2, 3, 4, 5].map(m => (
              <button key={m} className={`mood-btn${form.mood === m ? ' selected' : ''}`} onClick={() => setForm(f => ({ ...f, mood: m }))}>
                <span>{MOODS[m]}</span>
                <span className="ml">{MOOD_LABELS[m]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Update Progress</span>
            <strong style={{ color: 'var(--primary)' }}>{form.progress}%</strong>
          </label>
          <input
            type="range" className="prog-slider" min="0" max="100" value={form.progress}
            onChange={e => setForm(f => ({ ...f, progress: Number(e.target.value) }))}
          />
          <div className="slider-ticks"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
          <div className="form-hint">This will update the project's progress if higher than current.</div>
        </div>

        <div className="form-group">
          <label className="form-label">Blockers / Notes</label>
          <textarea
            className="form-input form-textarea"
            placeholder="Any blockers, next steps, or notes for yourself…"
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={() => setForm({ pid: '', date: isoToday(), done: '', mood: null, progress: 0, notes: '' })}>Clear</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? <><span className="spinner"></span> Saving…</> : '✓ Save Log'}
          </button>
        </div>
      </div>
    </>
  )
}
