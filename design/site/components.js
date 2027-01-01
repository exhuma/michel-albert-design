/* Michel Albert design system: component behaviour. Generated from design/components.mjs by scripts/sync.mjs; do not edit. */
(function(){
// Michel Albert design system: behaviour that CSS alone cannot express.
// Framework-free. Styles are in site/components.css, durations in the motion tokens.
const { drawBackdrop } = window.MaBackdrops

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const token = (el, name) => getComputedStyle(el).getPropertyValue(name).trim()
const ms = (el, name) => parseFloat(token(el, name))

/**
 * Move a selection mark onto *target*, its sibling in a positioned parent.
 *
 * The edge that points to the new place leaves first and the other one follows, so
 * the mark stretches. CSS transitions do the work. This means that a second move
 * continues from wherever the mark is at that moment.
 *
 * @param {HTMLElement} mark    an element with the class ma-mark
 * @param {HTMLElement} target  the selected item
 * @param {boolean} animate     false for the first placement and after a resize
 */
function moveMark(mark, target, animate = true) {
  const box = mark.parentElement
  const next = {
    left: target.offsetLeft,
    right: box.clientWidth - target.offsetLeft - target.offsetWidth,
    top: target.offsetTop,
    bottom: box.clientHeight - target.offsetTop - target.offsetHeight,
  }
  const sides = Object.keys(next)
  const speed = side => {
    const before = parseFloat(mark.style.getPropertyValue(`--${side}`))
    return next[side] < before ? 'var(--motion-front)' : 'var(--motion-back)'
  }
  mark.style.transitionDuration = animate ? sides.map(speed).join() : '0s'
  for (const side of sides) mark.style.setProperty(`--${side}`, `${next[side]}px`)
}

/**
 * Turn the buttons in *box* into a group with one travelling mark.
 *
 * Arrow keys move focus and selection together. Only the selected button is in the tab
 * order.
 *
 * @param {HTMLElement} box  a ma-tabs, ma-list or ma-grid that holds one ma-mark
 * @param {{step?: number, onPick?: (index: number) => void}} options  *step* is the
 *   number of columns of a grid, for the up and down keys
 */
function createSelection(box, { step = 1, onPick = () => {} } = {}) {
  const mark = box.querySelector('.ma-mark')
  const items = [...box.querySelectorAll('button')]
  const attribute = box.classList.contains('ma-tabs') ? 'aria-selected' : 'aria-current'
  let index = 0

  function pick(next, animate = true) {
    index = next
    items.forEach((item, i) => {
      item.tabIndex = i === index ? 0 : -1
      item.setAttribute(attribute, i === index)
    })
    moveMark(mark, items[index], animate)
    onPick(index)
  }

  items.forEach((item, i) => item.addEventListener('click', () => pick(i)))
  box.addEventListener('keydown', event => {
    const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: step, ArrowUp: -step }[event.key]
    const item = move && items[index + move]
    if (!item) return
    event.preventDefault()
    item.focus()
    pick(index + move)
  })
  new ResizeObserver(() => moveMark(mark, items[index], false)).observe(box)
  pick(0, false)
  return { pick, get index() { return index } }
}

/** Let an SVG *path* draw itself from its start. Use it when the selection changes. */
function drawLeader(path) {
  if (reduced()) return
  const length = path.getTotalLength()
  path.animate(
    [{ strokeDasharray: length, strokeDashoffset: length }, { strokeDasharray: length, strokeDashoffset: 0 }],
    { duration: ms(path, '--motion-draw'), easing: token(path, '--ease-settle') },
  )
}

const WHITE_ON_BLACK = { bg: '#000', line: '#fff', h: 0, s: 0, l: 0, dir: 1, span: 100 }

/** Draw the backdrop as a mask of *width* x *height* that fades out towards the middle. */
function edgeMask(width, height, style, seed) {
  const source = document.createElement('canvas')
  source.width = 1600
  source.height = 900
  drawBackdrop(source.getContext('2d'), style, seed, WHITE_ON_BLACK)

  const density = Math.min(devicePixelRatio || 1, 1.5)
  const mask = document.createElement('canvas')
  const w = mask.width = Math.round(width * density), h = mask.height = Math.round(height * density)
  const ctx = mask.getContext('2d')
  const cover = Math.max(w / source.width, h / source.height)
  const dw = source.width * cover, dh = source.height * cover
  ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh)

  const reach = clamp(width * 0.17, 70, 170) * density
  const image = ctx.getImageData(0, 0, w, h), px = image.data
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      const depth = Math.min(x, y, w - x, h - y) / reach
      px[i + 3] = depth < 1 ? px[i] * (1 - depth) ** 1.4 : 0
    }
  }
  ctx.putImageData(image, 0, 0)
  return mask.toDataURL()
}

const ENTRY = { rest: 'ebb', mode: 'swell', problem: 'fade', action: 'swell' }

/**
 * Show the situation of the whole app at the edge of *host*.
 *
 * Levels: 'rest' (nothing to tell), 'mode' (the user switched something on), 'problem'
 * (something is wrong, the app handles it) and 'action' (the user has to act). Only
 * 'action' keeps moving. The edge is never the only signal: the header has to name the
 * situation, and for 'action' it needs a button that calls calm().
 *
 * @param {HTMLElement} host  an element with the class ma-edge-host, usually the app's root
 * @param {{style?: string, seed: string}} options  the project's backdrop and its seed
 */
function createEdge(host, { style = 'contours', seed }) {
  const el = document.createElement('div')
  el.className = 'ma-edge'
  el.dataset.level = 'rest'
  el.setAttribute('aria-hidden', 'true')
  host.prepend(el)

  let size = '', missed = false

  function redraw() {
    const w = host.clientWidth, h = host.clientHeight, now = `${w}x${h}`
    if (!w || !h || now === size) return
    size = now
    el.style.maskImage = `url(${edgeMask(w, h, style, seed)})`
  }

  const look = () => {
    const { opacity, backgroundColor } = getComputedStyle(el)
    return { opacity, backgroundColor }
  }

  // Apply a change, and animate from what is on screen so that a quick second change never jumps.
  function change(kind, apply) {
    const from = look()
    for (const a of el.getAnimations()) a.cancel()
    apply()
    if (reduced()) return
    const to = look(), edge = ms(el, '--motion-edge')
    const frames = {
      swell: [from, { ...to, opacity: 1, offset: 0.4 }, to],
      ebb: [from, { ...from, opacity: 0, offset: 0.5 }, { ...to, opacity: 0, offset: 0.5 }, to],
      fade: [from, to],
    }[kind]
    el.animate(frames, { duration: edge * (kind === 'fade' ? 0.6 : 1), easing: 'ease-in-out' })
    if (el.dataset.level === 'action' && !('calm' in el.dataset)) {
      el.animate([{ opacity: to.opacity }, { opacity: to.opacity * 0.5 }, { opacity: to.opacity }], {
        duration: ms(el, '--motion-breath'), delay: edge, iterations: Infinity, easing: 'ease-in-out',
      })
    }
  }

  // The entry into 'action' plays again if the tab was hidden when it happened.
  function onVisible() {
    if (document.hidden || !missed) return
    missed = false
    change('swell', () => {})
  }

  const resize = new ResizeObserver(redraw)
  resize.observe(host)
  document.addEventListener('visibilitychange', onVisible)
  redraw()

  return {
    get level() { return el.dataset.level },
    /** Go to another level. */
    set(level) {
      if (!(level in ENTRY)) throw new RangeError(`Unknown edge level: ${level}`)
      if (level === el.dataset.level) return
      missed = level === 'action' && document.hidden
      change(ENTRY[level], () => { el.dataset.level = level; delete el.dataset.calm })
    },
    /** Stop the breathing but keep the colour. For the "Got it" button. */
    calm() {
      missed = false
      change('fade', () => { el.dataset.calm = '' })
    },
    /** Remove the edge and its listeners. */
    destroy() {
      resize.disconnect()
      document.removeEventListener('visibilitychange', onVisible)
      el.remove()
    },
  }
}

window.MaComponents={moveMark:moveMark,drawLeader:drawLeader,createSelection:createSelection,createEdge:createEdge};
})();
