import { passwordMatches, startSession, endSession } from '../../../lib/store/auth.js'
export const prerender = false

export async function POST({ request, cookies, redirect, url }) {
  const form = await request.formData()
  if (form.get('action') === 'logout') {
    endSession(cookies)
    return redirect('/admin', 303)
  }
  if (!passwordMatches(String(form.get('password') || ''))) {
    await new Promise((r) => setTimeout(r, 1200)) // slows down guessing
    return redirect('/admin?wrong=1', 303)
  }
  startSession(cookies, url.protocol === 'https:')
  return redirect('/admin', 303)
}
