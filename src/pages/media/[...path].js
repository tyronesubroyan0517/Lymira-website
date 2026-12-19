// Product pictures uploaded on the admin page, served from the private store.
// Only the images/ folder is reachable here; download files never are.
import { openFile } from '../../lib/store/storage.js'
export const prerender = false

export async function GET({ params }) {
  const p = params.path || ''
  if (!p.startsWith('images/') || p.includes('..')) return new Response('Not found', { status: 404 })
  const f = await openFile(p)
  if (!f) return new Response('Not found', { status: 404 })
  return new Response(f.stream, {
    headers: {
      'Content-Type': f.contentType,
      // File names carry a random suffix, so a picture at one address never changes.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
