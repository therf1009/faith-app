// There is only one display queue, and only on a signed-in island page.
// Workers take numeric art direction only. They never get a member record.
let current

export function closePrints() {
  current?.worker?.terminate()
  current = null
}

const home = .255

export function showPrints(root, designs, fallback) {
  const sheets = [...root.querySelectorAll('canvas[data-print]')]
  if (!sheets.length || sheets.length !== designs.length) return closePrints()
  if (current?.sheets[0] === sheets[0]) return
  const full = sheets[0].hasAttribute('data-turntable')
  const signature = JSON.stringify([full, designs])
  const same = current?.signature === signature
  const pictures = same ? current.pictures : new Map()
  const angle = same ? current.angle : home
  closePrints()
  const session = current = { sheets, signature, pictures, angle, worker: null }
  let busy = false, next = 0, pending = false

  const paint = (id, pixels) => {
    const sheet = sheets[id]
    const ctx = sheet.getContext('2d')
    const image = new ImageData(pixels, sheet.width, sheet.height)
    ctx.putImageData(image,0,0)
    pictures.set(id,pixels)
    sheet.dataset.ready = ''
  }
  function finish({id, pixels, failed}) {
    if (session !== current) return
    if (failed) {
      sheets[id].closest('.member-art').classList.add('no-print')
    } else paint(id,pixels)
    busy = false
    draw()
  }
  async function local(job) {
    try {
      const { model, render } = await fallback()
      if (session !== current) return
      finish({ id: job.id, pixels: render(model(job.design),job.width,job.angle,job.full) })
    } catch { finish({ id: job.id, failed: true }) }
  }
  function draw() {
    if (busy || session !== current) return
    while (next < sheets.length && pictures.has(next)) {
      paint(next,pictures.get(next))
      next++
    }
    if (next === sheets.length && !pending) return
    const id = pending ? 0 : next++
    pending = false
    busy = true
    const job = { id, design: designs[id], full, width: sheets[id].width, angle: session.angle }
    if (session.worker) {
      session.worker.onerror = e => {
        e.preventDefault()
        session.worker.terminate()
        session.worker = null
        local(job)
      }
      session.worker.postMessage(job)
    } else setTimeout(() => local(job),0)
  }

  try {
    const worker = new Worker(new URL('./member-worker.js', import.meta.url), { type: 'module' })
    session.worker = worker
    worker.onmessage = ({ data }) => finish(data)
  } catch { /* An older browser can still print one at a time on the page. */ }
  draw()
  if (!full) return
  const canvas = sheets[0]
  const turn = angle => {
    if (session !== current || !Number.isFinite(angle)) return
    session.angle = angle
    pending = true
    draw()
  }
  const step = n => turn(n === 0 ? home : session.angle + n*Math.PI/6)
  for(const button of canvas.parentNode.querySelectorAll('[data-turn]')) {
    button.addEventListener('click', () => step(Number(button.dataset.turn)))
  }
  canvas.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','Home'].includes(e.key)) return
    e.preventDefault()
    step(e.key === 'Home' ? 0 : e.key === 'ArrowLeft' ? -1 : 1)
  })
  let from = 0, start = 0
  canvas.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return
    from = e.clientX
    start = session.angle
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', e => {
    if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) {
      turn(start-(e.clientX-from)*Math.PI*2/canvas.clientWidth)
    }
  })
}
