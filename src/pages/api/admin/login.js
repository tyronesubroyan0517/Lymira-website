import { passwordMatches, startSession, endSession } from '../../../lib/store/auth.js'
import { tooManyTries, clearTries } from '../../../lib/store/tries.js'
export const prerender = false

export async function POST({ request, cookies, redirect, url, clientAddress }) {
  const form = await request.formData()
  if (form.get('action') === 'logout') {
    endSession(cookies)
    return redirect('/admin', 303)
  }
  // Counted before the password is looked at, so guesses sent all at once count too.
  if (tooManyTries(clientAddress)) return redirect('/admin?wait=1', 303)
  if (!passwordMatches(String(form.get('password') || ''))) {
    await new Promise((r) => setTimeout(r, 1200)) // slows down guessing
    return redirect('/admin?wrong=1', 303)
  }
  clearTries(clientAddress)
  startSession(cookies, url.protocol === 'https:')
  return redirect('/admin', 303)
}
