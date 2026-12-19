// Local testing only (no Vercel Blob token): the admin page sends files here instead.
import crypto from 'node:crypto'
import { isAdmin } from '../../../lib/store/auth.js'
import { usingBlob, writeLocalFile } from '../../../lib/store/storage.js'
export const prerender = false

export async function POST({ request, cookies, url }) {
  if (usingBlob() || !isAdmin(cookies)) return new Response('Not available', { status: 404 })
  const want = url.searchParams.get('pathname') || ''
  const m = want.match(/^(images|videos|files)\/([\w\-]+)(\.[a-z0-9]+)$/i)
  if (!m) return new Response('Bad name', { status: 400 })
  const pathname = `${m[1]}/${m[2]}-${crypto.randomBytes(8).toString('hex')}${m[3].toLowerCase()}`
  await writeLocalFile(pathname, Buffer.from(await request.arrayBuffer()))
  return Response.json({ pathname })
}
