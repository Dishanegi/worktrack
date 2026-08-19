export function buildReminderEmail({ name, appUrl, projectsCount, streak }) {
  const greeting = name ? `Hey ${name}` : 'Hey there'
  const encouragements = [
    "Even a tiny update keeps the momentum going ✨",
    "Your future self will thank you for this log 💫",
    "Progress, no matter how small, is still progress 🌱",
    "Showing up consistently is a superpower 🚀",
    "One update a day keeps the chaos away 😄",
  ]
  const tip = encouragements[new Date().getDay() % encouragements.length]

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>WorkTrack Reminder</title>
</head>
<body style="margin:0;padding:0;background:#0c0c14;font-family:'Segoe UI',system-ui,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0c0c14;padding:40px 20px">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#8b5cf6,#06b6d4);border-radius:16px 16px 0 0;padding:32px;text-align:center">
            <div style="font-size:36px;margin-bottom:8px">✦</div>
            <div style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.5px">WorkTrack</div>
            <div style="font-size:14px;color:rgba(255,255,255,0.75);margin-top:4px">Daily Progress Reminder</div>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background:#141422;padding:36px;border-radius:0 0 16px 16px;border:1px solid rgba(255,255,255,0.07);border-top:none">

            <p style="font-size:22px;font-weight:700;color:#e8e8f4;margin:0 0 8px">${greeting}! 👋</p>
            <p style="font-size:15px;color:#8080a0;margin:0 0 28px;line-height:1.6">
              You haven't logged your update for today yet. Don't let the day slip by without capturing your progress!
            </p>

            <!-- Stats row -->
            ${projectsCount > 0 ? `
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px">
              <tr>
                <td style="background:#1b1b2e;border-radius:12px;padding:16px;text-align:center;border:1px solid rgba(255,255,255,0.07)">
                  <div style="font-size:28px;font-weight:800;color:#8b5cf6">${projectsCount}</div>
                  <div style="font-size:12px;color:#8080a0;margin-top:4px">Active project${projectsCount !== 1 ? 's' : ''} waiting for your update</div>
                </td>
                ${streak > 1 ? `
                <td width="16"></td>
                <td style="background:#1b1b2e;border-radius:12px;padding:16px;text-align:center;border:1px solid rgba(255,255,255,0.07)">
                  <div style="font-size:28px;font-weight:800;color:#f59e0b">🔥 ${streak - 1}</div>
                  <div style="font-size:12px;color:#8080a0;margin-top:4px">Day streak at risk!</div>
                </td>` : ''}
              </tr>
            </table>
            ` : ''}

            <!-- Encouragement -->
            <div style="background:#1b1b2e;border-left:3px solid #8b5cf6;border-radius:0 10px 10px 0;padding:16px 20px;margin-bottom:28px">
              <p style="font-size:14px;color:#c0c0d8;margin:0;line-height:1.6;font-style:italic">${tip}</p>
            </div>

            <!-- CTA -->
            <div style="text-align:center;margin-bottom:28px">
              <a href="${appUrl}/log" style="display:inline-block;background:linear-gradient(135deg,#8b5cf6,#7c3aed);color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:14px 36px;border-radius:10px;letter-spacing:0.3px">
                📝 Log Today's Update →
              </a>
            </div>

            <p style="font-size:13px;color:#404058;text-align:center;margin:0;line-height:1.6">
              You're getting this because you enabled daily reminders in WorkTrack.<br>
              <a href="${appUrl}/settings" style="color:#8b5cf6;text-decoration:none">Manage reminder settings</a>
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:20px;text-align:center">
            <p style="font-size:12px;color:#303048;margin:0">Made with ♥ · WorkTrack</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}
