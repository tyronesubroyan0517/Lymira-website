// A plain-language summary of the shop for AI assistants (the llms.txt convention),
// built from the shop's own product list.
import { site, shelves } from '../data/content.js'
import { products } from '../data/store.js'

export function GET() {
  const shelf = (s) => {
    const items = products.filter((p) => p.shelf === s.id && !p.comingSoon)
    if (!items.length) return ''
    const lines = items.map((p) => `- [${p.title}](${site.domain}/products/${p.slug}): ${p.line}${p.price ? ` ${p.price}` : ''}`)
    return `## ${s.seo || s.name}\n${lines.join('\n')}\n`
  }
  const text = `# ${site.name}

> ${site.name} (web address lymiracollective.com) is a digital products studio: editable Canva invitations and cards, invitation websites guests open with one link, a self-care journal, and the Poppy feelings storybooks and activity books for children aged 3 to 8. Every product is an instant digital download, available worldwide. Nothing is shipped. ${site.tagline}.

${site.legal} Prices are in US dollars. A free Canva account is all a buyer needs to edit invitations and cards.

${shelves.filter((s) => s.id !== 'tailor-made').map(shelf).filter(Boolean).join('\n')}
## Tailor-made
- [Tailor-made designs](${site.domain}/tailor-made): custom invitations, cards, invitation websites and storybooks, designed to order. Orders start on WhatsApp.

## About and contact
- [Our Story](${site.domain}/story): how a teacher of nearly two decades started ${site.name}
- [Contact](${site.domain}/contact): WhatsApp or ${site.email}
`
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
