/**
 * Browser printing of a generated HTML document (A4, print or "Save as PDF"), the same way as
 * src/lib/roleCardPrint.ts: the page is written into an iframe and printed from there, so the
 * app's own layout never needs print styles. Used by the club event documents, whose preview
 * iframe is also the one that prints.
 *
 * Fixed-size boxes carry data-fit="<label>"; findOverflow() lists every such box whose content
 * doesn't fit (overflow is hidden in print, so nothing may be cut off without a warning).
 */

export const escHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** Labels of the data-fit boxes whose content is taller or wider than the box. */
export function findOverflow(doc: Document): string[] {
  const out: string[] = []
  doc.querySelectorAll<HTMLElement>('[data-fit]').forEach((el) => {
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) out.push(el.dataset.fit ?? 'A box')
  })
  return out
}

/** Waits for the iframe's document and its web fonts (capped, so a blocked font server never stops it). */
export async function frameReady(frame: HTMLIFrameElement): Promise<Document> {
  const doc = frame.contentDocument
  const win = frame.contentWindow
  if (!doc || !win) throw new Error('Printing is not available in this browser.')
  await new Promise<void>((resolve) => {
    if (doc.readyState === 'complete') resolve()
    else win.addEventListener('load', () => resolve(), { once: true })
    setTimeout(resolve, 3000)
  })
  await Promise.race([doc.fonts?.ready, new Promise((r) => setTimeout(r, 2500))])
  return doc
}

/** Prints the iframe's document; "Save as PDF" names the file after its <title>. */
export function printFrame(frame: HTMLIFrameElement): void {
  const win = frame.contentWindow
  const doc = frame.contentDocument
  if (!win || !doc) throw new Error('Printing is not available in this browser.')
  const previousTitle = document.title
  document.title = doc.title || previousTitle
  const restore = () => {
    document.title = previousTitle
  }
  win.addEventListener('afterprint', () => setTimeout(restore, 0), { once: true })
  setTimeout(restore, 120_000)
  win.focus()
  win.print()
}

/** Shared head: the fonts the documents use. */
export const PRINT_FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@600&family=Josefin+Sans:wght@600;700&family=Inter:ital,wght@0,400;0,500;0,700;1,400&display=swap" rel="stylesheet" />`
