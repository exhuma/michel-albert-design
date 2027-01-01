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

// How a backdrop divides a surface: the areas between its lines, its areas of one tone, or
// (for all other styles) the area around each stroke.
const DIVISION = { contours: 'between', ridges: 'between', mosaic: 'tone', facets: 'tone', barcode: 'tone' }
const ramp = (v, from, to) => clamp((v - from) / (to - from), 0, 1)

/** Call *visit* with every direct neighbour of pixel *i*. */
function neighbours(i, w, n, visit) {
  const x = i % w
  if (x) visit(i - 1)
  if (x < w - 1) visit(i + 1)
  if (i >= w) visit(i - w)
  if (i < n - w) visit(i + w)
}

/**
 * Cut a greyscale picture of a backdrop into pieces.
 *
 * @param {Uint8Array} tone  brightness of each pixel, row by row
 * @param {number} w         pixels per row
 * @param {string} division  'between', 'tone' or 'around', see DIVISION
 * @returns {Int32Array}     the number of the piece that each pixel belongs to
 */
function cutPieces(tone, w, division) {
  const n = tone.length, piece = new Int32Array(n).fill(-1), queue = new Int32Array(n)
  const seed = { between: v => v < 60, tone: () => true, around: v => v >= 90 }[division]
  const tolerance = division === 'tone' ? 1 : 255, smallest = division === 'around' ? 4 : 24
  let count = 0, end = 0
  for (let start = 0; start < n; start++) {
    if (piece[start] !== -1 || !seed(tone[start])) continue
    let last = end
    queue[last++] = start
    piece[start] = count
    for (let q = end; q < last; q++) {
      const from = queue[q]
      neighbours(from, w, n, i => {
        if (piece[i] !== -1 || !seed(tone[i]) || Math.abs(tone[i] - tone[from]) > tolerance) return
        piece[i] = count
        queue[last++] = i
      })
    }
    if (last - end < smallest) for (let q = end; q < last; q++) piece[queue[q]] = -2
    else { count++; end = last }
  }
  // Lines and specks join the piece that reaches them first.
  for (let q = 0; q < end; q++) {
    neighbours(queue[q], w, n, i => {
      if (piece[i] >= 0) return
      piece[i] = piece[queue[q]]
      queue[end++] = i
    })
  }
  return piece
}

/** The moment (0 to 1) at which the opening reaches each pixel. It starts at *x*, *y*. */
function arrivals(piece, w, x, y) {
  const h = piece.length / w, far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
  const distance = i => Math.hypot(i % w - x, Math.floor(i / w) - y) / far
  const first = []
  piece.forEach((p, i) => { first[p] = Math.min(first[p] ?? 1, distance(i)) })
  return Float32Array.from(piece, (p, i) => 0.6 * (first[p] ?? 0) + 0.4 * distance(i))
}

/** Prepare the opening on *canvas* and return a function that paints it at a progress from 0 to 1. */
function preparePanel(canvas, { style, seed, x, y, line, surface }) {
  const density = canvas.width / canvas.clientWidth, w = canvas.width, h = canvas.height
  const scale = Math.max(0.62 * density, w / 1920, h / 1080)
  const source = document.createElement('canvas')
  source.width = Math.ceil(1920 * scale)
  source.height = Math.ceil(1080 * scale)
  const from = source.getContext('2d', { willReadFrequently: true })
  drawBackdrop(from, style, seed, WHITE_ON_BLACK)
  const px = from.getImageData((source.width - w) >> 1, (source.height - h) >> 1, w, h).data
  const tone = Uint8Array.from({ length: w * h }, (_, i) => px[i * 4])
  const division = DIVISION[style] ?? 'around'
  const time = arrivals(cutPieces(tone, w, division), w, x * density, y * density)
  // Whole areas in the accent would be much louder than lines.
  const strength = (division === 'tone' ? 0.38 : 0.95) / Math.max(1, tone.reduce((a, b) => Math.max(a, b)))

  const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), out = image.data
  return progress => {
    const lines = progress * 1.32, panel = lines - 0.27 // the lines run ahead of the panel
    for (let i = 0, o = 0; i < time.length; i++, o += 4) {
      const t = time[i], fill = ramp(panel, t, t + 0.05)
      const stroke = tone[i] * strength * ramp(lines, t, t + 0.05) * (1 - ramp(panel, t, t + 0.3))
      const alpha = stroke + fill * (1 - stroke)
      for (let c = 0; c < 3; c++) out[o + c] = alpha && (line[c] * stroke + surface[c] * fill * (1 - stroke)) / alpha
      out[o + 3] = alpha * 255
    }
    ctx.putImageData(image, 0, 0)
  }
}

/** A colour token as [red, green, blue]. */
function rgb(el, name) {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.fillStyle = token(el, name)
  return [1, 3, 5].map(i => parseInt(ctx.fillStyle.slice(i, i + 2), 16))
}

/**
 * Let a dialog build itself from the pieces of the project's backdrop.
 *
 * The opening starts at the side of the button that was used. The lines run ahead, the
 * panel follows, and nothing of the pattern remains. Closing runs backwards and faster.
 * Put autofocus on the safe button.
 *
 * @param {HTMLDialogElement} dialog  a dialog with the class ma-dialog
 * @param {{style?: string, seed: string}} options  the project's backdrop and its seed
 */
function createDialog(dialog, { style = 'contours', seed }) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  let progress = 0, target = 0, frame = 0, before = 0, result, paint

  function show() {
    const building = progress < 1
    dialog.toggleAttribute('data-building', building)
    dialog.style.setProperty('--dialog-text', ramp(progress, 0.66, 0.95))
    dialog.style.setProperty('--dialog-scrim', ramp(progress, 0, 0.5))
    if (building) paint?.(progress)
  }

  function prepare(x, y) {
    const density = Math.min(devicePixelRatio || 1, 1.5)
    dialog.prepend(canvas)
    canvas.style.top = `${dialog.scrollTop}px`
    canvas.style.height = `${dialog.clientHeight}px`
    canvas.width = Math.round(dialog.clientWidth * density)
    canvas.height = Math.round(dialog.clientHeight * density)
    paint = preparePanel(canvas, {
      style, seed, x, y, line: rgb(dialog, '--accent'), surface: rgb(dialog, '--surface-300'),
    })
  }

  function step(now) {
    const change = (now - before) / ms(dialog, target ? '--motion-open' : '--motion-close')
    before = now
    progress = clamp(progress + (target ? change : -change), 0, 1)
    show()
    if (progress !== target) frame = requestAnimationFrame(step)
    else { frame = 0; finish() }
  }

  function finish() {
    if (!target) return dialog.close(result)
    canvas.remove()
    // The second half of a double click moves the focus to the dialog itself.
    if (document.activeElement === dialog) dialog.querySelector('[autofocus]')?.focus()
  }

  function run(to) {
    target = to
    if (reduced()) {
      progress = to
      show()
      finish()
    } else if (!frame) {
      before = performance.now()
      frame = requestAnimationFrame(step)
    }
  }

  function close(value) {
    if (!dialog.open || !target) return
    result = value
    if (!reduced() && progress === 1) { dialog.prepend(canvas); paint?.(1) }
    run(0)
  }

  // Escape plays the closing too.
  dialog.addEventListener('cancel', event => {
    if (event.target !== dialog) return
    event.preventDefault()
    close()
  })
  // The browser can also close a dialog by itself, for example with a form.
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frame)
    frame = progress = target = 0
    canvas.remove()
    dialog.removeAttribute('data-building')
  })

  return {
    /** Open the dialog. *from* is the button that was used. */
    open(from = document.activeElement) {
      if (!dialog.open) {
        dialog.toggleAttribute('data-building', true)
        dialog.showModal()
        if (!reduced()) {
          const a = from.getBoundingClientRect(), b = dialog.getBoundingClientRect()
          prepare(
            clamp(a.left + a.width / 2 - b.left, 0, b.width),
            clamp(a.top + a.height / 2 - b.top, 0, b.height),
          )
        }
      }
      run(1)
    },
    /** Close it. *value* becomes the dialog's returnValue. */
    close,
  }
}

window.MaComponents={moveMark:moveMark,drawLeader:drawLeader,createSelection:createSelection,createEdge:createEdge,createDialog:createDialog};
})();
