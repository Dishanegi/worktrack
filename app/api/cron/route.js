import { createServiceClient } from '@/lib/supabase/server'
import { Resend } from 'resend'
import { buildReminderEmail } from '@/lib/email'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  // Verify the request is from Vercel Cron or authenticated
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createServiceClient()
  const resend = new Resend(process.env.RESEND_API_KEY)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://worktrack.vercel.app'

  const today = new Date().toISOString().split('T')[0]

  try {
    // Get all users who have reminders enabled
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('reminder_enabled', true)

    if (error) throw error
    if (!profiles?.length) return Response.json({ sent: 0 })

    let sent = 0

    for (const profile of profiles) {
      // Check if user already logged today
      const { data: todayLog } = await supabase
        .from('logs')
        .select('id')
        .eq('user_id', profile.id)
        .eq('log_date', today)
        .limit(1)
        .single()

      if (todayLog) continue // Already logged today, skip

      // Check reminder time — only send if past their set reminder time
      const now = new Date()
      const [rh, rm] = (profile.reminder_time || '18:00').split(':').map(Number)
      if (now.getHours() < rh || (now.getHours() === rh && now.getMinutes() < rm)) continue

      // Count active projects
      const { count: projectsCount } = await supabase
        .from('projects')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .lt('progress', 100)

      // Calculate streak (consecutive days with logs before today)
      const { data: recentLogs } = await supabase
        .from('logs')
        .select('log_date')
        .eq('user_id', profile.id)
        .lt('log_date', today)
        .order('log_date', { ascending: false })
        .limit(30)

      let streak = 0
      const logDates = new Set(recentLogs?.map(l => l.log_date) || [])
      let checkDate = new Date(); checkDate.setDate(checkDate.getDate() - 1)
      while (logDates.has(checkDate.toISOString().split('T')[0])) {
        streak++
        checkDate.setDate(checkDate.getDate() - 1)
      }

      const email = profile.reminder_email || profile.email
      if (!email) continue

      await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL || 'WorkTrack <reminders@resend.dev>',
        to: email,
        subject: streak > 0
          ? `🔥 ${streak}-day streak at risk! Log your update, ${profile.name || 'friend'}`
          : `📝 Don't forget to log your update today, ${profile.name || 'friend'}!`,
        html: buildReminderEmail({
          name: profile.name,
          appUrl,
          projectsCount: projectsCount || 0,
          streak,
        }),
      })

      sent++
    }

    return Response.json({ ok: true, sent, checked: profiles.length })
  } catch (err) {
    console.error('Cron error:', err)
    return Response.json({ error: err.message }, { status: 500 })
  }
}
