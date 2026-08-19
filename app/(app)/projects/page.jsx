'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { COLORS, deadlineInfo, fmtDate, cap } from '@/lib/utils'

function toast(msg, icon = '✅') {
  window.dispatchEvent(new CustomEvent('wt-toast', { detail: { msg, icon } }))
}

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [logs, setLogs] = useState([])
  const [milestones, setMilestones] = useState([])
  const [filter, setFilter] = useState('all')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', desc: '', deadline: '', priority: 'medium', category: '', color: COLORS[0], progress: 0 })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const s = createClient()
    const [p, l, m] = await Promise.all([
      s.from('projects').select('*').order('created_at', { ascending: false }),
      s.from('logs').select('id,project_id,log_date').order('log_date', { ascending: false }),
      s.from('milestones').select('id,project_id,completed'),
    ])
    setProjects(p.data || [])
    setLogs(l.data || [])
    setMilestones(m.data || [])
  }

  function openAdd() { setForm({ name: '', desc: '', deadline: '', priority: 'medium', category: '', color: COLORS[0], progress: 0 }); setEditing(null); setModal(true) }
  function openEdit(p) { setForm({ name: p.name, desc: p.description || '', deadline: p.deadline || '', priority: p.priority, category: p.category || '', color: p.color, progress: p.progress }); setEditing(p.id); setModal(true) }

  async function save() {
    if (!form.name.trim()) { toast('Project name required', '⚠️'); return }
    const s = createClient()
    const payload = { name: form.name.trim(), description: form.desc.trim(), deadline: form.deadline || null, priority: form.priority, category: form.category.trim(), color: form.color, progress: Number(form.progress) }
    if (editing) {
      await s.from('projects').update(payload).eq('id', editing)
      toast('Project updated ✅')
    } else {
      const { data: { user } } = await s.auth.getUser()
      await s.from('projects').insert({ ...payload, user_id: user.id })
      toast('Project added! 🎉')
    }
    setModal(false); loadData()
  }

  async function del(id) {
    if (!confirm('Delete this project and all its logs / milestones?')) return
    const s = createClient()
    await Promise.all([
      s.from('projects').delete().eq('id', id),
      s.from('logs').delete().eq('project_id', id),
      s.from('milestones').delete().eq('project_id', id),
    ])
    toast('Project deleted 🗑️', '🗑️'); loadData()
  }

  let list = [...projects]
  if (filter === 'active') list = list.filter(p => p.progress < 100)
  if (filter === 'done') list = list.filter(p => p.progress >= 100)
  if (filter === 'high') list = list.filter(p => p.priority === 'high')
  list.sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]))

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div><div className="page-title">Projects</div><div className="page-sub">All your work in one place.</div></div>
          <button className="btn btn-primary" onClick={openAdd}>+ New Project</button>
        </div>
      </div>

      <div className="filter-row">
        {[['all','All'],['active','In Progress'],['done','Completed'],['high','High Priority']].map(([f, l]) => (
          <div key={f} className={`fpill${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>{l}</div>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="empty" style={{ gridColumn: '1/-1' }}>
          <div className="empty-ico">📁</div>
          <div className="empty-title">{filter === 'all' ? 'No projects yet' : 'No projects match this filter'}</div>
          {filter === 'all' && <><div className="empty-sub">Add your first project to get started.</div><button className="btn btn-primary" onClick={openAdd}>+ New Project</button></>}
        </div>
      ) : (
        <div className="grid g3">
          {list.map(p => {
            const dl = p.deadline ? deadlineInfo(p.deadline) : null
            const ms = milestones.filter(m => m.project_id === p.id)
            const msDone = ms.filter(m => m.completed).length
            const lastLog = logs.find(l => l.project_id === p.id)
            return (
              <div key={p.id} className="card card-hover">
                <div className="proj-strip" style={{ background: p.color }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 700 }}>{p.name}</div>
                    {p.category && <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 1 }}>{p.category}</div>}
                  </div>
                  <span className={`badge badge-${p.priority}`} style={{ marginLeft: 8, flexShrink: 0 }}>{cap(p.priority)}</span>
                </div>
                {p.description && <div style={{ fontSize: 12.5, color: 'var(--text2)', marginBottom: 8, lineHeight: 1.4 }}>{p.description.substring(0, 100)}{p.description.length > 100 ? '…' : ''}</div>}
                <div className="prog-wrap">
                  <div className="prog-lbl"><span>Progress</span><span style={{ fontWeight: 700 }}>{p.progress}%</span></div>
                  <div className="prog-bar"><div className="prog-fill" style={{ width: `${p.progress}%`, background: p.color }}></div></div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0 12px' }}>
                  {dl && <span className={`pill pill-${dl.cls}`}>📅 {dl.label}</span>}
                  {ms.length > 0 && <span className="pill">🎯 {msDone}/{ms.length}</span>}
                  {lastLog && <span className="pill">Last: {fmtDate(lastLog.log_date)}</span>}
                  {p.progress >= 100 && <span className="pill pill-success">✓ Done</span>}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <a href={`/log?pid=${p.id}`} className="btn btn-ghost btn-sm">📝 Log</a>
                  <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(p)} title="Edit">✏️</button>
                  <button className="btn btn-danger btn-sm btn-icon" onClick={() => del(p.id)} title="Delete">🗑️</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-head">
              <div className="modal-title">{editing ? 'Edit Project' : 'New Project'}</div>
              <button className="modal-x" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group"><label className="form-label">Name *</label><input className="form-input" placeholder="e.g. Website Redesign" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" placeholder="What is this project about?" value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} /></div>
            <div className="form-row">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Deadline</label>
                <input type="date" className="form-input" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Priority</label>
                <select className="form-input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
            <div className="form-group" style={{ marginTop: 14 }}>
              <label className="form-label">Category</label>
              <input className="form-input" placeholder="e.g. Work, Personal, Learning…" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Color</label>
              <div className="color-opts">
                {COLORS.map(c => <div key={c} className={`color-opt${form.color === c ? ' sel' : ''}`} style={{ background: c }} onClick={() => setForm(f => ({ ...f, color: c }))} />)}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Current Progress (%)</label>
              <input type="number" className="form-input" min="0" max="100" value={form.progress} onChange={e => setForm(f => ({ ...f, progress: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>Save Project</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
