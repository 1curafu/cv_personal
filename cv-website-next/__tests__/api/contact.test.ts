/** @jest-environment node */
const sendMock = jest.fn().mockResolvedValue({ data: { id: 'test-id' }, error: null })
jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: sendMock },
  })),
}))

// The route requires these to be configured before it will attempt a send.
process.env.RESEND_API_KEY = 're_test_key'
process.env.MAIL_TO = 'owner@example.com'

import { POST } from '@/app/api/contact/route'
import { resetRates } from '@/lib/ai'

function makeRequest(body: unknown, headers?: Record<string, string>) {
  return new Request('https://cv.vercel.app/api/contact', { method: 'POST', headers, body: JSON.stringify(body) })
}

describe('POST /api/contact', () => {
  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL
    sendMock.mockClear()
    resetRates()
  })

  it('returns 400 when required fields are missing', async () => {
    const res = await POST(makeRequest({ name: 'Alice' }))
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toBeTruthy()
  })

  it('returns 400 for invalid email', async () => {
    const res = await POST(makeRequest({ name: 'Alice', email: 'notanemail', subject: 'Hi', message: 'Hello' }))
    expect(res.status).toBe(400)
  })

  it('returns 200 for a valid request and sends the email', async () => {
    const res = await POST(makeRequest({
      name: 'Alice', email: 'alice@example.com',
      subject: 'Hello', message: 'Test message',
    }))
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data).toEqual({ ok: true })
    expect(sendMock).toHaveBeenCalledTimes(1)
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'owner@example.com', replyTo: 'alice@example.com' }),
    )
  })

  it('returns 500 when RESEND_API_KEY is not configured', async () => {
    const saved = process.env.RESEND_API_KEY
    delete process.env.RESEND_API_KEY
    const res = await POST(makeRequest({
      name: 'Alice', email: 'alice@example.com',
      subject: 'Hello', message: 'Test message',
    }))
    expect(res.status).toBe(500)
    expect(sendMock).not.toHaveBeenCalled()
    process.env.RESEND_API_KEY = saved
  })

  it('returns 500 when MAIL_TO is not configured', async () => {
    const saved = process.env.MAIL_TO
    delete process.env.MAIL_TO
    const res = await POST(makeRequest({
      name: 'Alice', email: 'alice@example.com',
      subject: 'Hello', message: 'Test message',
    }))
    expect(res.status).toBe(500)
    expect(sendMock).not.toHaveBeenCalled()
    process.env.MAIL_TO = saved
  })

  it('returns 400 when the request body is not valid JSON', async () => {
    const res = await POST(new Request('https://cv.test/api/contact', { method: 'POST', body: '{' }))
    expect(res.status).toBe(400)
    expect(sendMock).not.toHaveBeenCalled()
  })

  it('returns 400 when name or subject contains CR/LF (header injection)', async () => {
    const injected = await POST(makeRequest({
      name: 'Alice\r\nBcc: victim@example.com', email: 'alice@example.com',
      subject: 'Hello', message: 'Test message',
    }))
    expect(injected.status).toBe(400)

    const injectedSubject = await POST(makeRequest({
      name: 'Alice', email: 'alice@example.com',
      subject: 'Hi\nX-Header: evil', message: 'Test message',
    }))
    expect(injectedSubject.status).toBe(400)
    expect(sendMock).not.toHaveBeenCalled()
  })

  it('returns 400 when the message exceeds the maximum length', async () => {
    const res = await POST(makeRequest({
      name: 'Alice', email: 'alice@example.com',
      subject: 'Hello', message: 'x'.repeat(5001),
    }))
    expect(res.status).toBe(400)
    expect(sendMock).not.toHaveBeenCalled()
  })

  it('keeps the sender independent of visitor input', async () => {
    const res = await POST(makeRequest({
      name: 'A'.repeat(500), email: 'alice@example.com',
      subject: 'Hello', message: 'Test message',
    }))
    expect(res.status).toBe(200)
    expect(sendMock.mock.calls[0][0].from).toMatch(/^Atelier Khimich </)
  })

  it.each(['a?cc=x@example.com', 'a,b@example.com', 'a;copy@example.com'])('rejects mail delimiters in %s', async email => {
    const res = await POST(makeRequest({ name: 'Alice', email, subject: 'Hi', message: 'Hello' }))
    expect(res.status).toBe(400)
    expect(sendMock).not.toHaveBeenCalled()
  })

  it('escapes HTML and handles malformed Unicode and plus addressing', async () => {
    const res = await POST(makeRequest({ name: 'Alice', email: 'a+b@example.com', subject: 'Hi\ud800', message: '<script>' }))
    expect(res.status).toBe(200)
    const { html } = sendMock.mock.calls[0][0]
    expect(html).toContain('mailto:a%2Bb@example.com?subject=Re%3A%20Hi')
    expect(html).toContain('&lt;script&gt;')
  })

  it('returns 500 when Resend responds with an error object', async () => {
    sendMock.mockResolvedValueOnce({ data: null, error: { message: 'rejected' } })
    const res = await POST(makeRequest({
      name: 'Alice', email: 'alice@example.com',
      subject: 'Hello', message: 'Test message',
    }))
    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data.ok).toBeUndefined()
  })

  it('returns 500 when the Resend call throws', async () => {
    sendMock.mockRejectedValueOnce(new Error('network down'))
    const res = await POST(makeRequest({
      name: 'Alice', email: 'alice@example.com',
      subject: 'Hello', message: 'Test message',
    }))
    expect(res.status).toBe(500)
  })

  it('returns 403 for cross-site origin requests', async () => {
    const res = await POST(makeRequest(
      { name: 'Alice', email: 'alice@example.com', subject: 'Hi', message: 'Hello' },
      { host: 'cv.vercel.app', origin: 'https://evil.example' },
    ))
    expect(res.status).toBe(403)
    expect(sendMock).not.toHaveBeenCalled()
  })

  it('rate-limits bursts from the same IP with 429', async () => {
    const body = { name: 'Alice', email: 'alice@example.com', subject: 'Hi', message: 'Hello' }
    for (let i = 0; i < 5; i++) {
      const r = await POST(makeRequest(body, { 'x-forwarded-for': '203.0.113.10' }))
      expect(r.status).toBe(200)
    }
    const blocked = await POST(makeRequest(body, { 'x-forwarded-for': '203.0.113.10' }))
    expect(blocked.status).toBe(429)
  })
})
