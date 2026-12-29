// Admin sign-in: one password (ADMIN_PASSWORD in Vercel), kept as a signed cookie for 7 days.
import crypto from 'node:crypto'

export const COOKIE = 'lymira_admin'
const WEEK = 7 * 24 * 60 * 60

// The password is always part of the key, so changing it signs everyone out.
const secret = () => `${process.env.ADMIN_SESSION_SECRET || ''}:${process.env.ADMIN_PASSWORD || ''}`
const sign = (v) => crypto.createHmac('sha256', 'lymira-admin:' + secret()).update(v).digest('base64url')

export function passwordMatches(input) {
  const real = process.env.ADMIN_PASSWORD
  if (!real || typeof input !== 'string') return false
  const a = crypto.createHash('sha256').update(input).digest()
  const b = crypto.createHash('sha256').update(real).digest()
  return crypto.timingSafeEqual(a, b)
}

export function startSession(cookies, secure) {
  const expires = String(Math.floor(Date.now() / 1000) + WEEK)
  cookies.set(COOKIE, `${expires}.${sign(expires)}`, { httpOnly: true, secure, sameSite: 'strict', path: '/', maxAge: WEEK })
}

export function endSession(cookies) {
  cookies.delete(COOKIE, { path: '/' })
}

export function isAdmin(cookies) {
  if (!process.env.ADMIN_PASSWORD) return false
  const raw = cookies.get(COOKIE)?.value
  if (!raw) return false
  const [expires, mac] = raw.split('.')
  if (!expires || !mac || Number(expires) < Date.now() / 1000) return false
  const good = Buffer.from(sign(expires))
  const given = Buffer.from(mac)
  return good.length === given.length && crypto.timingSafeEqual(good, given)
}
