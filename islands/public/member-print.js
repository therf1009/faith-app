import { sculpt } from './member-sculpt.js'

/*
 * A fixed orthographic camera for a small paper sculpture. Two depth passes
 * let the individual pieces cast shadows on each other. A single worker
 * makes one print at a time, even where the main map has no WebGL context.
 * No tick loop, library download, live scene or GPU surface per member.
 */
const { cos, sin, min, max, hypot, round, ceil, floor } = Math
const D = 384, elevation = .56, lamp = -.84, high = .94
const opening = .255
const left = sin(lamp)*cos(high), up = sin(high), near = cos(lamp)*cos(high)
const empty = -100

function project(mesh, size, height, angle, pitch, scale, centre) {
  const turn = cos(angle), side = sin(angle), slope = sin(pitch), rise = cos(pitch)
  const projected = new Map()
  function point(p) {
    if (projected.has(p)) return projected.get(p)
    const [x,y,z] = p, d = x*side+z*turn
    const xyz = [(x*turn-z*side)*scale+size/2, (d*slope-y*rise+centre)*scale+height/2, d*rise+y*slope]
    projected.set(p,xyz)
    return xyz
  }
  const depth = new Float32Array(size*height).fill(empty)
  const visible = centre !== null ? new Uint16Array(size*height) : null
  for (let i=0;i<mesh.length;i++) {
    const f = mesh[i]
    const [x,y,z] = point(f[0]), [bx,by,bz] = point(f[1]), [cx,cy,cz] = point(f[2])
    const ux = bx-x, uy = by-y, vx = cx-x, vy = cy-y
    const det = ux*vy-uy*vx
    if (Math.abs(det)<.001) continue
    const x0=max(0,ceil(min(x,bx,cx))), x1=min(size-1,floor(max(x,bx,cx)))
    const y0=max(0,ceil(min(y,by,cy))), y1=min(height-1,floor(max(y,by,cy)))
    // Edge functions are affine. Step them across a scan line.
    const ds = vy/det, dt = -uy/det
    for (let row=y0;row<=y1;row++) {
      let s = ((x0-x)*vy-(row-y)*vx)/det, t = ((row-y)*ux-(x0-x)*uy)/det
      for(let col=x0,j=row*size+col;col<=x1;col++,j++,s+=ds,t+=dt) {
        if(s<-.00001 || t<-.00001 || s+t>1.00001) continue
        const d = z+s*(bz-z)+t*(cz-z)
        if(d>depth[j]) {
          depth[j]=d
          if(visible) visible[j]=i
        }
      }
    }
  }
  return { depth, visible }
}

function normal([a,b,c,tint],eye) {
  const u=b[0]-a[0], v=b[1]-a[1], w=b[2]-a[2]
  const p=c[0]-a[0], q=c[1]-a[1], r=c[2]-a[2]
  const x=v*r-w*q,y=w*p-u*r,z=u*q-v*p
  const factor = (x*eye[0]+y*eye[1]+z*eye[2]<0?-1:1)/(hypot(x,y,z)||1)
  const light = max(0,(x*left+y*up+z*near)*factor)
  const ambient = .75+.086*y*factor
  const glint = (light>.86 ? (light-.86)*.42 : 0)
  return [tint>>16,tint>>8&255,tint&255,ambient,light,glint]
}

export function model(design) {
  const mesh = sculpt(design)
  const scale = D/14
  const shadow = project(mesh,D,D,lamp,high,scale,null).depth
  // Bound every possible turn once. A tall accent stays inside its card
  // and rotating the model cannot make the lens zoom in and out.
  let low = Infinity, highPoint = -Infinity, wide = 0, back = Infinity, front = -Infinity, across = 0
  const projected = new Set()
  for (const face of mesh) for (let i=0;i<3;i++) {
    const point = face[i]
    if (projected.has(point)) continue
    projected.add(point)
    const [x,y,z] = point
    const radius = hypot(x,z), middle = -y*cos(elevation), span = radius*sin(elevation)
    const faceY = middle+(x*sin(opening)+z*cos(opening))*sin(elevation)
    wide = max(wide,radius)
    low = min(low,middle-span)
    highPoint = max(highPoint,middle+span)
    back = min(back,faceY)
    front = max(front,faceY)
    across = max(across,Math.abs(x*cos(opening)-z*sin(opening)))
  }
  const frame = (a,b,r) => ({ centre: -(a+b)/2, extent: 1.075*max(2*r,(b-a)*4/3) })
  return { mesh,shadow,scale, card: frame(back,front,across), orbit: frame(low,highPoint,wide) }
}

export function render({ mesh,shadow,scale,card,orbit }, width, angle = opening, full = false) {
  if(!Number.isInteger(width) || width<64 || width>1152 || width%4 || !Number.isFinite(angle)) throw new RangeError('Bad print size or angle')
  const height = width*3/4, pixels = new Uint8ClampedArray(width*height*4)
  const rise=cos(elevation), slope=sin(elevation), turn=cos(angle), side=sin(angle)
  const sunX=cos(lamp), sunZ=sin(lamp), sunH=sin(high), sunV=cos(high)
  const { centre, extent } = full || angle !== opening ? orbit : card
  const ratio = width/extent
  const {depth,visible}=project(mesh,width,height,angle,elevation,ratio,centre)
  const colors = mesh.map(f=>normal(f,[side*rise,slope,turn*rise]))
  const step = max(1,round(width*.004))
  for(let j=0;j<height;j++) {
    const y=(j-height/2)/ratio-centre
    for(let i=0,k=j*width;i<width;i++,k++) {
      const d=depth[k]
      if(d===empty) continue
      const x=(i-width/2)/ratio, front=d*rise+y*slope
      const wx=x*turn+front*side, wy=d*slope-y*rise, wz=front*turn-x*side
      const [r,g,b,ambient,light,glint]=colors[visible[k]]
      const ahead=wx*sunZ+wz*sunX
      const u=round((wx*sunX-wz*sunZ)*scale+D/2), v=round((ahead*sunH-wy*sunV)*scale+D/2)
      const z=ahead*sunV+wy*sunH+.043/max(.36,light)
      let off=0
      if(light>0 && u>0 && v>0 && u<D-1 && v<D-1) {
        for(let l=(v-1)*D+u;l<=(v+1)*D+u;l+=D) {
          off+=Number(shadow[l-1]>z)+Number(shadow[l]>z)+Number(shadow[l+1]>z)
        }
      }
      // A soft contact line where two sheets of card meet.
      let contact=0
      for(let q=-1;q<=1;q+=2) {
        const a=depth[k+step*q]-d,c=depth[k+width*step*q]-d
        if(a>.087 && a<1.6) contact++
        if(c>.087 && c<1.6) contact++
      }
      const shade = ambient+(.30*light+glint)*(1-off/9)-.04*contact
      const bounce = (1-light)*6
      const p=4*k
      pixels[p]=r*shade+bounce
      pixels[p+1]=g*shade+bounce
      pixels[p+2]=b*shade+bounce*2
      pixels[p+3]=255
    }
  }
  return pixels
}
