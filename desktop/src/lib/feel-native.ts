/** Stops a window doing what only a web page does. Links are stopped in `links.rs`. */
export function feelNative() {
  // On a Mac, Escape leaves full screen unless the page says it's dealt with. Anything
  // it's meant for still gets it
  window.addEventListener(
    'keydown',
    event => {
      if (event.key === 'Escape') event.preventDefault()
    },
    { capture: true }
  )

  // The page's own right-click menu has Reload in it. Text keeps its menu, for spelling
  // and copying. In dev, holding ⌥ brings the menu up anywhere, for Inspect Element
  window.addEventListener('contextmenu', event => {
    if (isText(event.target) || (import.meta.env.DEV && event.altKey)) return
    event.preventDefault()
  })
}

function isText(target: EventTarget | null) {
  return (
    (target instanceof Element &&
      target.closest('input, textarea, [contenteditable="true"]') !== null) ||
    getSelection()?.isCollapsed === false
  )
}
