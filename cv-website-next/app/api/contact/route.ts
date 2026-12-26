import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { checkRateDistributed, clientIp, isAllowedOrigin, readSmallJson } from '@/lib/ai'

interface ContactBody {
  name: string
  email: string
  subject: string
  message: string
}

/** Upper bound on the free-text message to keep the mail endpoint from being abused. */
const MAX_MESSAGE_LENGTH = 5000

/** Strip control characters that enable email header injection, trim, and cap length. */
function sanitizeHeader(s: string, maxLen = 200): string {
  return Array.from(s.replace(/[\p{Cc}\p{Cs}"<>]/gu, '').trim()).slice(0, maxLen).join('')
}

/** HTML-escape a string before placing it in an HTML email body. */
function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Branded, email-client-safe (table + inline styles) message template. */
function renderEmail(name: string, email: string, subject: string, message: string) {
  const nameH = esc(name)
  const emailH = esc(email)
  const subjectH = esc(subject)
  const messageH = esc(message).replace(/\n/g, '<br>')
  const address = esc(encodeURIComponent(email).replace('%40', '@'))
  const replyHref = `mailto:${address}?subject=${encodeURIComponent('Re: ' + subject)}`

  // Palette mirrors Atelier Khimich (paper, ink, terracotta).
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
</head>
<body style="margin:0;padding:0;background:#EDE6D8;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">New letter from ${nameH} via Atelier Khimich</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDE6D8;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#f6f2ea;border:1px solid #d9d0c1;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
        <tr><td style="background:#0E0E10;padding:22px 30px;">
          <div style="color:#B86A47;font-size:11px;letter-spacing:.16em;text-transform:uppercase;">Atelier Khimich</div>
          <div style="color:#EDE6D8;font-size:20px;font-weight:600;margin-top:5px;">New letter from your desk</div>
        </td></tr>
        <tr><td style="padding:26px 30px 6px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#0E0E10;">
            <tr>
              <td style="padding:9px 0;color:#6f6a5f;width:84px;vertical-align:top;">From</td>
              <td style="padding:9px 0;font-weight:600;">${nameH}</td>
            </tr>
            <tr>
              <td style="padding:9px 0;color:#6f6a5f;vertical-align:top;border-top:1px solid #e4dccd;">Email</td>
              <td style="padding:9px 0;border-top:1px solid #e4dccd;"><a href="mailto:${address}" style="color:#9A5236;font-weight:600;text-decoration:none;">${emailH}</a></td>
            </tr>
            <tr>
              <td style="padding:9px 0;color:#6f6a5f;vertical-align:top;border-top:1px solid #e4dccd;">Subject</td>
              <td style="padding:9px 0;font-weight:600;border-top:1px solid #e4dccd;">${subjectH}</td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:10px 30px 4px;">
          <div style="color:#6f6a5f;font-size:11px;text-transform:uppercase;letter-spacing:.12em;margin-bottom:9px;">Message</div>
          <div style="background:#EDE6D8;border-left:2px solid #B86A47;padding:16px 18px;color:#0E0E10;font-size:15px;line-height:1.6;">${messageH}</div>
        </td></tr>
        <tr><td style="padding:22px 30px 30px;">
          <a href="${replyHref}" style="display:inline-block;color:#0E0E10;font-weight:700;font-size:14px;text-decoration:none;padding:6px 0;border-bottom:2px dashed #B86A47;">Reply to ${nameH} &#8599;</a>
        </td></tr>
        <tr><td style="padding:16px 30px;background:#EDE6D8;border-top:1px solid #d9d0c1;color:#6f6a5f;font-size:12px;line-height:1.5;">
          Sent from the contact form on Atelier Khimich. Just hit reply to respond.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

  const text =
    `New message from your CV site\n\n` +
    `From:    ${name}\n` +
    `Email:   ${email}\n` +
    `Subject: ${subject}\n\n` +
    `Message:\n${message}\n\n` +
    `— Reply directly to this email to respond to ${name}.`

  return { html, text }
}

function isValidBody(b: unknown): b is ContactBody {
  if (!b || typeof b !== 'object') return false
  const { name, email, subject, message } = b as Record<string, unknown>
  return (
    typeof name    === 'string' && name.trim().length > 0 && name.length <= 500 && !/[\r\n]/.test(name) &&
    typeof email   === 'string' && email.length <= 254 && /^[\w.+%'-]+@[\w-]+(?:\.[\w-]+)+$/.test(email) &&
    typeof subject === 'string' && subject.trim().length > 0 && subject.length <= 300 && !/[\r\n]/.test(subject) &&
    typeof message === 'string' && message.trim().length > 0 && message.length <= MAX_MESSAGE_LENGTH
  )
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const ip = clientIp(req)
  if (!(await checkRateDistributed(`contact:${ip}`, 5, 60))) {
    return NextResponse.json({ error: 'Too many messages. Please try again in a minute.' }, { status: 429 })
  }

  const parsed = await readSmallJson<unknown>(req, 20_480)
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.status === 413 ? 'Payload too large' : 'Invalid JSON' },
      { status: parsed.status },
    )
  }
  const body = parsed.data

  if (!isValidBody(body)) {
    return NextResponse.json(
      { error: 'All fields (name, email, subject, message) are required.' },
      { status: 400 }
    )
  }

  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.MAIL_TO
  if (!apiKey || !to) {
    console.error('Contact form not configured: set RESEND_API_KEY and MAIL_TO.')
    return NextResponse.json({ error: 'Email service is not configured.' }, { status: 500 })
  }

  const { name, email, subject, message } = body
  const safeName    = sanitizeHeader(name)
  const safeSubject = sanitizeHeader(subject)
  // Resend only allows sending from a verified domain or its test address.
  const fromAddress = process.env.MAIL_FROM ?? 'onboarding@resend.dev'

  const resend = new Resend(apiKey)
  const { html, text } = renderEmail(safeName, email.trim(), safeSubject, message.trim())

  try {
    const { error } = await resend.emails.send({
      from:    `Atelier Khimich <${fromAddress}>`,
      to,
      replyTo: email,
      subject: `[CV Contact] ${safeSubject}`,
      text,
      html,
    })

    if (error) {
      console.error('Mail provider rejected the contact request.')
      return NextResponse.json({ error: 'Failed to send email.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch {
    console.error('Mail provider unavailable.')
    return NextResponse.json({ error: 'Failed to send email.' }, { status: 500 })
  }
}
