// Streams a bought file. Checks with Stripe that the order is paid and includes the product.
import { paidOrder } from '../../lib/store/orders.js'
import { openFile } from '../../lib/store/storage.js'
export const prerender = false

export async function GET({ url }) {
  const order = await paidOrder(url.searchParams.get('session_id'))
  if (!order?.paid || order.expired || !order.products?.length) return new Response('This download link is not valid. Please contact hello@lymiracollective.com.', { status: 403 })
  const slug = url.searchParams.get('item')
  const product = slug ? order.products.find((p) => p.slug === slug) : order.products[0]
  const file = product?.files?.[Number(url.searchParams.get('file') || 0)]
  if (!file) return new Response('Not found', { status: 404 })
  const f = await openFile(file.pathname)
  if (!f) return new Response('Not found', { status: 404 })
  const name = (file.name || file.pathname.split('/').pop()).replace(/["\\\r\n]/g, '')
  return new Response(f.stream, {
    headers: {
      'Content-Type': f.contentType,
      'Content-Length': String(f.size),
      'Content-Disposition': `attachment; filename="${name.replace(/[^\x20-\x7E]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'private, no-store',
    },
  })
}
