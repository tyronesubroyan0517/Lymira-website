// Product pictures and cover videos uploaded on the admin page, served from the private
// store. Only the images/ and videos/ folders are reachable here; download files never are.
import { openFile } from '../../lib/store/storage.js'
export const prerender = false

export async function GET({ params, request }) {
  const p = params.path || ''
  if (!/^(images|videos)\//.test(p) || p.includes('..')) return new Response('Not found', { status: 404 })
  const isVideo = p.startsWith('videos/')
  const range = isVideo ? request.headers.get('range') : null
  const f = await openFile(p, { range })
  if (!f) return new Response('Not found', { status: 404 })
  const headers = {
    'Content-Type': f.contentType,
    // File names carry a random suffix, so a file at one address never changes.
    'Cache-Control': 'public, max-age=31536000, immutable',
  }
  if (isVideo) headers['Accept-Ranges'] = 'bytes'
  if (f.size) headers['Content-Length'] = String(f.size)
  if (f.range) headers['Content-Range'] = f.range
  return new Response(f.stream, { status: f.range ? 206 : 200, headers })
}
