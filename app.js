const $ = id => document.getElementById(id)
const board = $('board'), ctx = board.getContext('2d')
let original, boxes = [], drag, generation = 0

function rectangle([x,y], [u,v]) {
  return [Math.floor(Math.min(x,u)), Math.floor(Math.min(y,v)),
          Math.ceil(Math.max(x,u)), Math.ceil(Math.max(y,v))]
}

function render() {
  ctx.clearRect(0,0,board.width,board.height)
  ctx.drawImage(original,0,0)
  ctx.fillStyle = '#000'
  for (const [x,y,r,b] of boxes) ctx.fillRect(x,y,r-x,b-y)
  $('save').disabled = !boxes.length || !!drag
  $('undo').disabled = !boxes.length || !!drag
  $('statusText').textContent = board.width+' × '+board.height+' px   ·   '+boxes.length+(boxes.length===1?' mask':' masks')
}

function show(source) {
  original = source
  boxes = []
  drag = null
  board.width = source.width
  board.height = source.height
  board.hidden = false
  $('hint').hidden = true
  render()
}

async function load(file) {
  const ticket = ++generation
  board.hidden = $('save').disabled = $('undo').disabled = true
  original = drag = null
  $('statusText').textContent = 'Opening…'
  try {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error()
    const image = await createImageBitmap(file)
    if (ticket !== generation) return
    if (image.width * image.height > 32000000 || Math.max(image.width,image.height)>16384) throw Error()
    show(image)
  } catch {
    if (ticket === generation) $('statusText').textContent = 'Unreadable or oversized image. Try a smaller PNG.'
  }
}

$('file').onchange = e => { if (e.target.files.length) load(e.target.files[0]) }
$('sample').onclick = () => {
  generation++
  const c = document.createElement('canvas')
  c.width = 860
  c.height = 260
  const g = c.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0,0,860,260)
  g.fillStyle = '#183450'
  g.font = 'bold 32px system-ui'
  g.fillText('Delivery confirmation',52,85)
  g.font = '26px monospace'
  g.fillText('Contact: demo@example.org',52,160)
  g.fillText('Order:   4731-8295',52,208)
  show(c)
}
function point(e) {
  const r = board.getBoundingClientRect()
  return [Math.min(board.width,Math.max(0,(e.clientX-r.left)*board.width/r.width)),
          Math.min(board.height,Math.max(0,(e.clientY-r.top)*board.height/r.height))]
}
board.onpointerdown = e => {
  if (drag || e.button !== 0 || !original) return
  board.setPointerCapture(e.pointerId)
  drag = {id:e.pointerId,start:point(e)}
  render()
}
board.onpointermove = e => {
  if (drag?.id !== e.pointerId) return
  boxes.push(rectangle(drag.start,point(e)))
  render()
  boxes.pop()
}
board.onpointerup = board.onpointercancel = board.onlostpointercapture = e => {
  if (drag?.id !== e.pointerId) return
  const end = point(e)
  if (e.type === 'pointerup' && end[0] !== drag.start[0] && end[1] !== drag.start[1])
    boxes.push(rectangle(drag.start,end))
  drag = null
  render()
}
$('undo').onclick = () => { boxes.pop(); render() }
function png() {
  return new Promise(resolve => board.toBlob(resolve,'image/png'))
}
$('save').onclick = async () => {
  const blob = await png()
  if (!blob) { $('statusText').textContent = 'Export failed'; return }
  const a = document.createElement('a')
  a.download = 'redacted.png'
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
