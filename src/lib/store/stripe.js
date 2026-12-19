// Stripe client. The secret key is read from the STRIPE_SECRET_KEY environment variable,
// which is set in Vercel and never written into this repository.
import Stripe from 'stripe'

let client
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  if (!client) {
    const opts = {}
    // Local testing against a mock Stripe server only.
    if (process.env.STRIPE_API_BASE) {
      const u = new URL(process.env.STRIPE_API_BASE)
      Object.assign(opts, { host: u.hostname, port: u.port, protocol: u.protocol.replace(':', '') })
    }
    client = new Stripe(key, opts)
  }
  return client
}
