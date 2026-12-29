// Limits password guesses on the admin sign-in: 5 tries per visitor in 15 minutes.
// The count lives in the running server's memory, so it starts again when Vercel starts a
// fresh server. A Vercel Firewall rule on /api/admin/login is the stronger second lock.
const MAX = 5
const WINDOW = 15 * 60 * 1000
const tries = new Map() // visitor -> { count, until }

// One home or phone connection can hold many IPv6 addresses, so those count as one visitor.
const visitor = (ip) => (String(ip).includes(':') && !String(ip).includes('.') ? String(ip).split(':').slice(0, 4).join(':') : String(ip))

export function tooManyTries(ip, now = Date.now()) {
  if (tries.size > 5000) for (const [k, t] of tries) if (t.until < now) tries.delete(k)
  const key = visitor(ip)
  let t = tries.get(key)
  if (!t || t.until < now) tries.set(key, (t = { count: 0, until: now + WINDOW }))
  return ++t.count > MAX
}

export const clearTries = (ip) => tries.delete(visitor(ip))
