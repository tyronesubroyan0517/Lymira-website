// Where the store keeps its catalog, product pictures and download files.
// On Vercel this is a private Vercel Blob store (BLOB_READ_WRITE_TOKEN is set when the
// store is connected to the project). Without that token, `npm run dev` keeps everything
// in a local .data folder so the admin pages can be tried out on a laptop.
import fs from 'node:fs/promises'
import path from 'node:path'
import { put, get, del } from '@vercel/blob'

const LOCAL_DIR = path.join(process.cwd(), '.data')

export const usingBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN)

function localPath(pathname) {
  const full = path.resolve(LOCAL_DIR, pathname)
  if (!full.startsWith(LOCAL_DIR + path.sep)) throw new Error('Bad path')
  return full
}

export async function readJSON(pathname) {
  if (!usingBlob()) {
    try {
      return JSON.parse(await fs.readFile(localPath(pathname), 'utf8'))
    } catch (e) {
      if (e.code === 'ENOENT') return null
      throw e
    }
  }
  const res = await get(pathname, { access: 'private', useCache: false })
  if (!res || res.statusCode !== 200) return null
  return JSON.parse(await new Response(res.stream).text())
}

export async function writeJSON(pathname, data) {
  const body = JSON.stringify(data, null, 2)
  if (!usingBlob()) {
    await fs.mkdir(path.dirname(localPath(pathname)), { recursive: true })
    await fs.writeFile(localPath(pathname), body)
    return
  }
  await put(pathname, body, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  })
}

// Opens a stored file for streaming. Returns null when it does not exist.
// `range` is an HTTP Range header (videos need it: Safari will not play a video that cannot
// be fetched in pieces). When it is honoured, `range` in the result holds the Content-Range.
export async function openFile(pathname, { range } = {}) {
  if (!usingBlob()) {
    try {
      const buf = await fs.readFile(localPath(pathname))
      const m = range && /^bytes=(\d*)-(\d*)$/.exec(range)
      if (m && (m[1] || m[2])) {
        let start = m[1] ? Number(m[1]) : Math.max(0, buf.length - Number(m[2]))
        let end = m[1] && m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1
        if (start <= end && start < buf.length) {
          const part = buf.subarray(start, end + 1)
          return { stream: new Blob([part]).stream(), size: part.length, contentType: guessType(pathname), range: `bytes ${start}-${end}/${buf.length}` }
        }
      }
      return { stream: new Blob([buf]).stream(), size: buf.length, contentType: guessType(pathname) }
    } catch (e) {
      if (e.code === 'ENOENT') return null
      throw e
    }
  }
  const res = await get(pathname, { access: 'private', ...(range ? { headers: { range } } : {}) })
  if (!res || res.statusCode !== 200) return null
  const contentRange = res.headers.get('content-range')
  const size = Number(res.headers.get('content-length')) || res.blob.size
  return { stream: res.stream, size, contentType: res.blob.contentType || guessType(pathname), range: contentRange || undefined }
}

// Local mode only: saves an upload sent from the admin page.
export async function writeLocalFile(pathname, buffer) {
  if (usingBlob()) throw new Error('Local uploads are only for local testing')
  await fs.mkdir(path.dirname(localPath(pathname)), { recursive: true })
  await fs.writeFile(localPath(pathname), buffer)
}

export async function removeFile(pathname) {
  if (!usingBlob()) return fs.rm(localPath(pathname), { force: true })
  return del(pathname)
}

const TYPES = {
  webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  pdf: 'application/pdf', zip: 'application/zip', epub: 'application/epub+zip',
  mp3: 'audio/mpeg', mp4: 'video/mp4', webm: 'video/webm', json: 'application/json',
}
export const guessType = (p) => TYPES[p.split('.').pop().toLowerCase()] || 'application/octet-stream'
