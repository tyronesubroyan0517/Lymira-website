// Gives the admin page permission to upload a picture or a download file straight to the
// private store (files can be far larger than a normal request allows).
import { handleUpload } from '@vercel/blob/client'
import { isAdmin } from '../../../lib/store/auth.js'
export const prerender = false

const IMAGE_TYPES = ['image/webp', 'image/jpeg', 'image/png']
const FILE_TYPES = ['application/pdf', 'application/zip', 'application/x-zip-compressed', 'application/epub+zip', 'audio/mpeg', 'video/mp4', 'image/webp', 'image/jpeg', 'image/png']

export async function POST({ request, cookies }) {
  const body = await request.json()
  if (body?.type === 'blob.generate-client-token' && !isAdmin(cookies)) return new Response('Please sign in again', { status: 401 })
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const image = pathname.startsWith('images/')
        if (!image && !pathname.startsWith('files/')) throw new Error('Bad folder')
        return {
          allowedContentTypes: image ? IMAGE_TYPES : FILE_TYPES,
          maximumSizeInBytes: image ? 15 * 1024 * 1024 : 500 * 1024 * 1024,
          addRandomSuffix: true,
        }
      },
    })
    return Response.json(result)
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 })
  }
}
