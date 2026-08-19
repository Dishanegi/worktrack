'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { deadlineInfo, fmtDate } from '@/lib/utils'

function toast(msg, icon = '✅') {
  window.dispatchEvent(new CustomEvent('wt-toast', { detail: { msg, icon } }))
}

export default function Milestones() {
  const [projects, setProjects] = useState([])
  const [milestones, setMilestones] = useState([])
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ pid: '', title: '', desc: '', date: '' })

  useEffect(() => { load() }, [])

  async function load() {
    const s = createClient()
    const [p, m] = await Promise.all([
      s.from('projects').select('*').order('name'),
      s.from('milestones').select('*').order('created_at', { ascending: false }),
    ])
    setProjects(p.data || [])
    setMilestones(m.data || [])
  }

  async function save() {
    if (!form.pid) { toast('Select a project', '⚠️'); return }
    if (!form.title.trim()) { toast('Title required', '⚠️'); return }
    const s = createClient()
    const { data: { user } } = await s.auth.getUser()
    await s.from('milestones').insert({ user_id: user.id, project_id: form.pid, title: form.title.trim(), description: form.desc.trim() || null, target_date: form.date || null })
    toast('Milestone added! 🎯')
    setModal(false); setForm({ pid: '', title: '', desc: '', date: '' }); load()
  }

  async function toggle(ms) {
    const s = createClient()
    await s.from('milestones').update({ completed: !ms.completed, completed_at: !ms.completed ? new Date().toISOString() : null }).eq('id', ms.id)
    if (!ms.completed) toast('Milestone complete! 🎉', '🎉')
    load()
  }

  async function del(id) {
    const s = createClient()
    await s.from('milestones').delete().eq('id', id)
    toast('Milestone removed', '🗑️'); load()
  }

  if (!projects.length) return (
    <div className="empty">
      <div className="empty-ico">🎯</div>
      <div className="empty-title">No projects yet</div>
      <div className="empty-sub">Add a project first, then set milestones.</div>
      <a href="/projects" className="btn btn-primary">+ New Project</a>
    </div>
  )

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div><div className="page-title">Milestones</div><div className="page-sub">Key checkpoints across your projects.</div></div>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ New Milestone</button>
        </div>
      </div>

      {projects.map(proj => {
        const ms = milestones.filter(m => m.project_id === proj.id).sort((a, b) => {
          if (a.target_date && b.target_date) return new Date(a.target_date) - new Date(b.target_date)
          return a.target_date ? -1 : 1
        })
        const done = ms.filter(m => m.completed).length

        return (
          <div key={proj.id} className="card" style={{ marginBottom: 14 }}>
            <div className="sec-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="dot" style={{ background: proj.color, width: 13, height: 13 }}></span>
                <div className="sec-title">{proj.name}</div>
                {ms.length > 0 && <span style={{ fontSize: 11.5, color: 'var(--text2)' }}>{done}/{ms.length} done</span>}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => { setForm(f => ({ ...f, pid: proj.id })); setModal(true) }}>+ Add</button>
            </div>

            {ms.length === 0
              ? <div style={{ fontSize: 13, color: 'var(--text2)' }}>No milestones yet — add one above.</div>
              : ms.map(m => {
                  const dl = m.target_date ? deadlineInfo(m.target_date) : null
                  return (
                    <div key={m.id} className="ms-item">
                      <div className={`ms-check${m.completed ? ' done' : ''}`} onClick={() => toggle(m)}>{m.completed ? '✓' : ''}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className={`ms-title${m.completed ? ' done' : ''}`}>{m.title}</div>
                        {m.description && <div style={{ fontSize: 11.5, color: 'var(--text2)', marginTop: 3 }}>{m.description}</div>}
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                          {dl && <span className={`pill pill-${dl.cls}`} style={{ fontSize: 10 }}>📅 {dl.label}</span>}
                          {m.completed && m.completed_at && <span className="pill pill-success" style={{ fontSize: 10 }}>Done {fmtDate(m.completed_at.split('T')[0])}</span>}
                        </div>
                      </div>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => del(m.id)}>✕</button>
                    </div>
                  )
                })
            }
          </div>
        )
      })}

      {modal && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-head">
              <div className="modal-title">New Milestone</div>
              <button className="modal-x" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Project *</label>
              <select className="form-input" value={form.pid} onChange={e => setForm(f => ({ ...f, pid: e.target.value }))}>
                <option value="">— Select —</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" placeholder="e.g. First draft complete" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input form-textarea" placeholder="What does completing this look like?" value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} style={{ minHeight: 66 }} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Date</label>
              <input type="date" className="form-input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>Add Milestone</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
