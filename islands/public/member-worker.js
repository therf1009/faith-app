import { model, render } from './member-print.js'

// At most one mesh and shadow map are retained for turning a selected island.
let last = '', previous
self.onmessage = ({ data: { id, design, width, angle, full } }) => {
  try {
    const key = JSON.stringify(design)
    if(key !== last) {
      previous = model(design)
      last = key
    }
    const pixels = render(previous,width,angle,full)
    self.postMessage({ id, pixels }, [pixels.buffer])
  } catch {
    self.postMessage({ id, failed: true })
  }
}
