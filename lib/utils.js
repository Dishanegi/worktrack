export function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36)
}

export function isoToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso + 'T00:00:00')
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const diff = Math.round((d - now) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined })
}

export function deadlineInfo(deadline) {
  if (!deadline) return null
  const now = new Date(); now.setHours(0, 0, 0, 0)
  const d = new Date(deadline + 'T00:00:00')
  const diff = Math.round((d - now) / 86400000)
  if (diff < 0) return { cls: 'danger', label: `${Math.abs(diff)}d overdue` }
  if (diff === 0) return { cls: 'warning', label: 'Due today' }
  if (diff <= 3) return { cls: 'warning', label: `${diff}d left` }
  if (diff <= 7) return { cls: 'success', label: `${diff}d left` }
  return { cls: 'muted', label: fmtDate(deadline) }
}

export const MOODS = { 1: '😔', 2: '😐', 3: '🙂', 4: '😊', 5: '🤩' }
export const MOOD_LABELS = { 1: 'Rough', 2: 'Okay', 3: 'Good', 4: 'Great', 5: 'Amazing' }

export const COLORS = ['#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#6366f1', '#f97316', '#e11d48']

export function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : ''
}
