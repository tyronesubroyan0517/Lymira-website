import { isAdmin } from '../../../lib/store/auth.js'
import { saveProduct } from '../../../lib/store/admin.js'
export const prerender = false

export async function POST({ request, cookies, url }) {
  if (!isAdmin(cookies)) return Response.json({ error: 'Please sign in again.' }, { status: 401 })
  if (!request.headers.get('content-type')?.includes('application/json')) return Response.json({ error: 'Bad request' }, { status: 400 })
  try {
    const { product, rebuilding } = await saveProduct(await request.json(), process.env.SITE_URL || url.origin)
    return Response.json({ ok: true, slug: product.slug, rebuilding, sellsHere: Boolean(product.stripePrice && product.files.length) })
  } catch (e) {
    console.error('[admin save]', e)
    return Response.json({ error: e.message || 'Something went wrong.' }, { status: 400 })
  }
}
