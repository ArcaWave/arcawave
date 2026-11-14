export const EMAIL = 'help@arcawave.xyz'

/**
 * Copy the contact address and announce it; the <CopyToast /> in App listens.
 * Use as an onClick handler on any "contact" link instead of opening a mail app.
 */
export async function copyEmail(e) {
  e?.preventDefault?.()
  let ok = false
  try {
    await navigator.clipboard.writeText(EMAIL)
    ok = true
  } catch {
    // older browsers / insecure contexts: fall back to a hidden textarea
    try {
      const ta = document.createElement('textarea')
      ta.value = EMAIL
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      ok = document.execCommand('copy')
      ta.remove()
    } catch {
      ok = false
    }
  }
  window.dispatchEvent(new CustomEvent('arcawave:copied', { detail: { ok } }))
}
