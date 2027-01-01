// Push Pull Dead: die detaillierten Figuren. Jedes Körperteil wird einmal gezeichnet und danach als fertiges Bild bewegt.
// Koordinaten in Figuren-Einheiten: 0,0 steht zwischen den Füßen, nach oben negativ, die Figur schaut nach rechts.
(function (root) {
'use strict'
const INK = '#1b1412', TAU = Math.PI * 2, LINE = 4.5
// ---------- Bausteine ----------
// Pfade nur mit absoluten Punkten "x,y". q.w verformt sie (Muskeln), q.rec merkt sich die Bildgröße, q.white ist der Trefferblitz.
const ell = (x, y, a, b) => { const k = .552; return `M${x - a},${y} C${x - a},${y - b * k} ${x - a * k},${y - b} ${x},${y - b} C${x + a * k},${y - b} ${x + a},${y - b * k} ${x + a},${y} C${x + a},${y + b * k} ${x + a * k},${y + b} ${x},${y + b} C${x - a * k},${y + b} ${x - a},${y + b * k} ${x - a},${y}Z` }
const line = (q, P, w, col) => { q.c.lineWidth = w; q.c.strokeStyle = col; q.c.stroke(P) }
const part = (d, fill, inner = [], w = LINE) => q => {
  const s = q.w(d); q.rec(s); const P = new Path2D(s), c = q.c
  c.fillStyle = q.white ? '#fff' : fill; c.fill(P)
  if (!q.white && inner.length) { c.save(); c.clip(P); for (const f of inner) f({ ...q, rec: () => {} }); c.restore() }
  line(q, P, w, INK)
}
const fl = (d, col, o = 1) => q => { if (q.white) return; q.c.globalAlpha = o; q.c.fillStyle = col; q.c.fill(new Path2D(q.w(d))); q.c.globalAlpha = 1 }
const ln = (d, w = 2.5, col = INK) => q => { if (!q.white) line(q, new Path2D(q.w(d)), w, col) }
// Mehrere Formen mit einem gemeinsamen Umriss: Locken, Finger
const blobs = (ds, fill) => q => { const P = ds.map(d => { const s = q.w(d); q.rec(s); return new Path2D(s) }); for (const p of P) line(q, p, LINE * 2, INK); q.c.fillStyle = q.white ? '#fff' : fill; for (const p of P) q.c.fill(p) }
const fingers = (ds, w, fill) => q => { const P = ds.map(d => { const s = q.w(d); q.rec(s, w); return new Path2D(s) }); for (const p of P) line(q, p, w + LINE * 2, INK); for (const p of P) line(q, p, w, q.white ? '#fff' : fill) }
const text = (s, x, y, size, col, rot = 0) => q => { if (q.white) return; const c = q.c; c.save(); c.translate(x, y); c.scale(q.dir, 1); c.rotate(rot * q.dir); c.font = size + 'px Impact,Bangers,sans-serif'; c.textAlign = 'center'; c.fillStyle = col; c.fillText(s, 0, 0); c.restore() }

const store = new Map()
const same = s => s
// Zeichnet eine Liste von Bausteinen als Bild. res: Bildpunkte je Einheit
function put(c, res, key, list, o = {}) {
  const step = Math.ceil(Math.log2(res) * 3), full = key + '|' + step + (o.white ? 'w' : '') + (o.dir < 0 ? 'l' : ''); let s = store.get(full)
  if (!s) {
    if (store.size > 500) store.clear() // alte Größen und Muskelstufen
    const k = 2 ** (step / 3), b = [1e9, 1e9, -1e9, -1e9], cv = document.createElement('canvas'), g = cv.getContext('2d')
    const q = { c: g, w: o.warp ? d => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => o.warp(+x, +y).map(v => v.toFixed(1)).join()) : same, white: o.white, dir: o.dir < 0 ? -1 : 1,
      rec: (d, w = 0) => { for (const [, x, y] of d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) { b[0] = Math.min(b[0], x - w); b[1] = Math.min(b[1], y - w); b[2] = Math.max(b[2], +x + w); b[3] = Math.max(b[3], +y + w) } } }
    for (const f of list) f(q) // erster Durchgang misst nur
    const x = b[0] - 7, y = b[1] - 7, w = b[2] - x + 7, h = b[3] - y + 7
    cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k)
    g.scale(k, k); g.translate(-x, -y); g.lineJoin = g.lineCap = 'round'
    for (const f of list) f(q)
    store.set(full, s = { cv, x, y, w: cv.width / k, h: cv.height / k })
  }
  c.drawImage(s.cv, s.x, s.y, s.w, s.h)
}
const resOf = c => { const m = c.getTransform(); return Math.hypot(m.a, m.b) }
const at = (c, x, y, a, f) => { c.save(); c.translate(x, y); if (a) c.rotate(a); f(); c.restore() }
const shade = (c, r) => { c.fillStyle = 'rgba(27,20,18,.28)'; c.beginPath(); c.ellipse(0, 2, r, 14, 0, 0, TAU); c.fill() }
const mix = (a, b, t) => a + (b - a) * t, snap = v => Math.round(v * 20) / 20
// Haut: Farbe, Schatten, Licht
const SKIN = { normal: ['#f0b184', '#c97f57', '#ffd3ad'], rot: ['#f2876a', '#c4503a', '#ffb79c'], zombie: ['#93b65a', '#5f7f3a', '#bcd983'] }
const SHOE = (col, dark) => [part('M-13,40 L11,40 C13,50 30,51 33,61 L33,66 L-17,66 C-19,56 -16,48 -13,40Z', col, [fl('M-20,56 L36,56 L36,68 L-20,68Z', '#fff'), fl('M-20,38 L-6,38 C-10,50 -10,54 -10,57 L-22,57Z', dark), ln('M4,45 L13,42 M8,49 L18,46', 2.4, '#fff')])]

// ---------- Knacks ----------
const ARM = (k, [a, b, h]) => ({
  up: [part('M18,-12 C10,-24 -22,-16 -22,18 C-29,38 -26,58 -16,70 C-10,82 9,82 14,68 C22,50 21,26 22,6Z', a, [fl('M-30,-20 C-14,-14 -16,8 -12,22 C-18,40 -12,56 -6,70 L-10,84 L-34,80Z', b), fl('M-4,-12 C8,-16 13,-4 9,8 C3,6 -3,0 -4,-12Z', h), fl('M5,26 C13,32 13,46 7,56 C1,46 1,34 5,26Z', h), ln('M-19,22 C-8,28 2,24 10,14'), ln('M-15,60 C-10,66 -4,66 0,62', 2.2, b)])],
  fore: [part('M-13,0 C-20,16 -12,32 -4,44 L18,44 C23,28 21,12 14,-2 C10,-11 -9,-11 -13,0Z', a, [fl('M-22,-8 L-7,-8 C-10,12 -4,30 2,46 L-22,46Z', b), fl('M8,2 C15,10 16,22 13,30 C8,22 6,10 8,2Z', h), ln('M2,4 C5,14 5,24 4,32', 2, b)]),
    part('M-8,31 L21,31 L20,42 L-5,42Z', '#fff', [fl('M-10,30 L0,30 L2,44 L-10,44Z', '#c9ccd4'), ln('M-8,36 L22,36', 1.8, '#e3262e')], 4)],
  // Faust von außen: Handrücken, vier Finger, Daumen innen. 0,0 ist das Handgelenk
  fist: [part('M-12,-3 C-20,4 -22,15 -19,23 C-19,33 -9,34 -8,26 C-7,35 3,35 4,27 C5,35 14,34 14,26 C16,32 24,30 23,20 C24,10 20,2 13,-3Z', a, [fl('M-26,-6 L-11,-6 C-15,8 -14,22 -9,36 L-26,36Z', b), fl('M-3,1 C6,-1 13,3 16,9 C9,11 1,9 -3,1Z', h), ln('M-8,27 L-8,18 M4,28 L4,18 M14,26 L13,17', 2.6), ln('M-15,15 C-12,12 -10,12 -8,15 M-5,14 C-2,11 1,11 3,14 M7,13 C9,11 12,11 14,14', 2, b)]),
    part('M12,0 C22,1 29,8 28,17 C27,25 18,27 15,21 C13,17 17,14 14,10Z', a, [fl('M20,20 C24,20 27,17 26,12 L32,12 L30,26 L18,26Z', b), ln('M21,10 C24,12 24,15 23,17', 2, h)], 4)],
})
const LEG = [a => [part('M-16,-8 C-25,12 -20,30 -13,44 L10,44 C13,28 16,12 14,-8Z', a[0], [fl('M-28,-10 L-10,-10 C-16,12 -10,28 -6,46 L-26,46Z', a[1]), fl('M5,2 C11,10 9,20 5,28 C3,20 2,10 5,2Z', a[2]), fl('M-26,28 L20,28 L20,46 L-26,46Z', '#fff'), fl('M-26,32 L20,32 L20,36 L-26,36Z', '#e3262e'), fl('M-26,28 L-12,28 L-8,46 L-26,46Z', '#1b1412', .15)]), ...SHOE('#e3262e', '#a5141c')],
  [part('M-20,-16 C-25,8 -28,30 -27,47 L22,49 C23,28 23,6 20,-16Z', '#2b2f3a', [fl('M-30,-18 L-12,-18 C-16,8 -16,30 -15,52 L-32,52Z', '#171a22'), ln('M14,-6 C8,2 0,6 -8,6 M12,34 C6,38 -2,39 -8,38', 2.2, '#0e1016'), ln('M-26,42 L24,44', 2.4, '#e3262e')])]]
const TORSO = (a, hem) => [part('M-48,-206 C-30,-220 30,-220 48,-206 C58,-184 46,-146 38,-112 L-38,-112 C-46,-146 -58,-184 -48,-206Z', a[0], [fl('M-62,-212 L-34,-216 C-44,-180 -34,-140 -26,-110 L-62,-108Z', a[1]), ln('M-2,-200 L-1,-186', 2.4, a[1]), ln('M-26,-205 C-18,-199 -10,-198 -6,-200 M24,-205 C16,-199 8,-198 4,-200', 2.2, a[1])]),
  part(`M-34,-213 C-30,-192 -16,-182 0,-182 C16,-182 30,-192 34,-213 L45,-208 C38,-188 44,-172 51,-166 C48,-144 41,-128 40,${hem} C14,${hem + 7} -14,${hem + 7} -40,${hem} C-41,-128 -48,-144 -51,-166 C-44,-172 -38,-188 -45,-208Z`, '#e3262e', [
    fl('M-62,-216 L-38,-216 C-38,-180 -34,-140 -24,-94 L-62,-94Z', '#a5141c'), fl('M20,-180 C34,-176 40,-166 40,-156 C30,-152 18,-156 12,-162Z', '#ff5a52'),
    ln('M0,-180 C2,-168 2,-160 0,-152 M-34,-160 C-24,-150 -10,-150 0,-156 C12,-150 28,-150 38,-162', 2.4, '#7d0c14'), ln('M34,-130 C26,-124 18,-122 10,-122 M36,-116 C28,-111 20,-110 14,-110 M-34,-126 C-28,-120 -20,-118 -14,-118', 2.2, '#7d0c14'), text('PUSH', 1, -129, 19, '#fff', -.05)])]
// Leichte Locken: [x, y, Radius], erst hinter dem Kopf (auch an den Seiten), dann Strähnen über der Stirn
const BACK = [[-33, -256, 8], [-36, -270, 10], [-35, -286, 12], [-25, -301, 14], [-7, -310, 15], [13, -311, 15], [29, -302, 13], [38, -288, 10], [40, -275, 7]]
const FRONT = [[-31, -270, 7], [-31, -259, 5], [-26, -284, 10], [-12, -292, 12], [6, -295, 12], [22, -292, 11], [34, -284, 8]]
const wave = ([x, y, r]) => { const p = (a, b) => (x + a * r).toFixed(1) + ',' + (y + b * r).toFixed(1); return `M${p(-.7, .5)} C${p(-.7, -.5)} ${p(.3, -.9)} ${p(.55, -.2)} C${p(.6, .2)} ${p(.2, .35)} ${p(.05, .1)}` }
const gloss = ([x, y, r]) => `M${x - r * .3},${(y - r * .7).toFixed(1)} C${x + r * .2},${(y - r * .9).toFixed(1)} ${x + r * .6},${(y - r * .6).toFixed(1)} ${(x + r * .75).toFixed(1)},${(y - r * .1).toFixed(1)}`
const curls = (l, big) => [blobs(l.map(([x, y, r]) => ell(x, y, r, r)), '#63391b'), ln(l.filter(q => q[2] >= big).map(wave).join(' '), 2.2, '#3a1e0b'), ln(l.filter(q => q[2] > 10).map(gloss).join(' '), 2.6, '#9a6634')]
const HEAD = (a, veins) => [...curls(BACK, 10),
  part('M-17,-232 L19,-232 L24,-206 C10,-196 -8,-196 -22,-206Z', a[0], [fl('M-28,-238 L32,-238 L26,-220 C10,-212 -8,-212 -24,-202Z', a[1])]),
  part('M-32,-282 C-35,-250 -26,-226 4,-218 C28,-220 40,-244 38,-282 C34,-306 -28,-306 -32,-282Z', a[0], [fl('M-40,-300 L-18,-300 C-24,-256 -14,-230 12,-214 L-40,-214Z', a[1]), fl('M-34,-244 C-22,-236 20,-236 40,-246 L36,-214 L-20,-214Z', '#8a5a3c', .38), fl(ell(28, -250, 6, 4), '#ff8f74', .6)]),
  part('M-29,-260 C-41,-267 -44,-247 -30,-242Z', a[0], [ln('M-36,-258 C-34,-254 -33,-252 -32,-248', 2, a[1])]),
  part(ell(0, -260, 9.5, 10), '#fff', [fl(ell(3.5, -259, 5, 6), '#7a4520'), fl(ell(4, -259, 2.6, 3.4), INK), fl(ell(5.4, -261.6, 1.5, 1.7), '#fff')], 3), part(ell(25, -260, 8.5, 10), '#fff', [fl(ell(27.5, -259, 4.8, 6), '#7a4520'), fl(ell(28, -259, 2.6, 3.4), INK), fl(ell(29.4, -261.6, 1.5, 1.7), '#fff')], 3),
  ln('M-12,-273 C-4,-277 4,-275 10,-270', 5.5, '#3a1e0b'), ln('M19,-270 C25,-275 31,-276 36,-273', 5.5, '#3a1e0b'), ln('M15,-258 C21,-250 21,-247 13,-246', 2.8),
  part('M0,-238 C10,-234 22,-235 30,-241 C28,-229 18,-225 10,-227 C4,-229 0,-233 0,-238Z', '#7d0c14', [fl('M-2,-241 L34,-243 L30,-234 C20,-230 8,-230 0,-234Z', '#fff'), ln('M10,-239 L10,-232 M19,-239 L19,-232', 1.3, '#aaa')], 3),
  ...(veins ? [ln('M-24,-278 L-18,-272 L-20,-266 M34,-278 L31,-272 L34,-267', 2, '#a5141c'), fl(['-16,-246', '-10,-236', '33,-240', '22,-280'].map(v => { const [x, y] = v.split(',').map(Number); return ell(x, y, 2, 2) }).join(' '), '#b3141c')] : []),
  ...curls(FRONT, 8)]
const PLATE = (x, w, h, col, hi) => part(`M${x - w},${-h} L${x + w},${-h} L${x + w},${h} L${x - w},${h}Z`, col, [fl(`M${x - w},${-h} L${x - w * .3},${-h} L${x - w * .3},${h} L${x - w},${h}Z`, hi)])
const ROD = (l, w) => [ln(`M${-l},0 L${l},0`, w + 8), ln(`M${-l},0 L${l},0`, w, '#c9ccd4'), ln(`M${-l},-1.5 L${l},-1.5`, 1.6, '#fff')]
const IRON = { kurz: [...ROD(30, 6), ...[-1, 1].flatMap(s => [PLATE(s * 21, 6, 22, '#4a4d55', '#7c808a'), PLATE(s * 32, 4.5, 15, '#33363d', '#62666f')])],
  lang: [...ROD(128, 6), ...[-1, 1].flatMap(s => [PLATE(s * 100, 6, 52, '#e3262e', '#ff6a5f'), PLATE(s * 113, 5, 36, '#2f6fde', '#7ba6f2')])] }
const BAR = [null, ['kurz', .8], ['kurz', 1.1], ['kurz', 1.5], ['kurz', 2], ['lang', 1]] // wächst mit jeder Stufe
const K = .267

// s: Werte der Figur, o: Haltung { dir, t, walk, side, punch, kick, boost, dead, flex }
function hero(c, s, o) {
  const mad = id => s.crazy.includes(id), g = o.boost ? 1.12 : 1, tone = o.boost || mad('stack') ? 'rot' : 'normal', skin = SKIN[tone], dir = o.dir || 1
  const kA = snap(Math.max(.7, Math.min(2, (.85 + .08 * s.arms + .02 * s.back) * g))), kT = snap(Math.min(1.8, (.9 + .07 * s.back + .03 * s.arms) * g)), kL = snap(Math.min(1.8, .88 + .08 * s.legs)), kF = snap(.85 + .25 * kA)
  const [iron, ik] = !o.flex && !mad('kran') && (mad('ego') ? ['lang', 1.7] : BAR[s.bar]) || [], both = iron === 'lang'
  const sw = o.walk ? Math.sin(o.t * 11) : 0, pun = o.punch || 0, kick = o.kick || 0
  c.save(); c.scale(K, K); shade(c, 50 * kT + 24); if (o.dead) c.rotate(.5); c.scale(dir, 1); c.translate(0, -Math.abs(sw) * 7)
  const res = resOf(c), wide = k => (x, y) => [x * k, y]
  const leg = (x, a, b) => at(c, x, -110, a, () => {
    at(c, 0, 48, b, () => put(c, res, tone + 'wade' + kL, LEG[0](skin), { warp: (x, y) => [x * (y < 38 ? kL : mix(kL, 1, .7)), y] }))
    put(c, res, 'hose' + kL, LEG[1], { warp: wide(kL) })
  })
  const hx = 21 * (.5 + .5 * kL), run = o.walk ? 1 : 0
  leg(-hx, sw * .55 + .05, run * (.15 + .6 * Math.max(0, Math.cos(o.t * 11)))); leg(hx, kick ? -1.5 * kick : -sw * .55 - .05, kick ? 0 : run * (.15 + .6 * Math.max(0, -Math.cos(o.t * 11))))
  // Arme: a Schulter, b Ellbogen. Die Faust kommt erst nach dem Eisen, damit sie es umgreift
  const A = ARM(kA, skin), arm = side => {
    const hit = both ? pun : (side < 0) === !!o.side ? pun : 0, m = hit > .3 ? 1 : -side
    let a = both ? mix(side < 0 ? -.35 : -.25, -1.45, hit) : mix(side * -.12 + side * sw * .5, -1.5, hit), b = both ? mix(-1, -.1, hit) : mix(o.walk ? -1 : side < 0 ? -.22 : -.08, -.05, hit)
    if (o.flex) { a = -side * 1.5; b = -side * 1.75 }
    const mx = o.flex ? -side : m, x = side * (45 * kT + 10 * kA), y = -192, ex = x - Math.sin(a) * 68 - Math.cos(a) * 2 * kA * mx, ey = y + Math.cos(a) * 68 - Math.sin(a) * 2 * kA * mx, r = a + b, wx = 7 * kA * mx
    return { mx, a, r, x, y, ex, ey, hx: ex + Math.cos(r) * wx - Math.sin(r) * 42, hy: ey + Math.sin(r) * wx + Math.cos(r) * 42 }
  }
  const draw = q => { at(c, q.ex, q.ey, q.r, () => { c.scale(q.mx, 1); put(c, res, tone + 'unterarm' + kA, A.fore, { warp: wide(kA) }) }); at(c, q.x, q.y, q.a, () => { c.scale(q.mx, 1); put(c, res, tone + 'oberarm' + kA, A.up, { warp: wide(kA) }) }) }
  const fist = q => at(c, q.hx, q.hy, q.r, () => { c.scale(q.mx, 1); put(c, res, tone + 'faust' + kF, A.fist, { warp: (x, y) => [x * kF, y * kF] }) })
  const grip = q => [q.hx - Math.sin(q.r) * 15 * kF, q.hy + Math.cos(q.r) * 15 * kF]
  const L = arm(-1), R = arm(1), front = both || o.side && pun > 0
  if (!front) { draw(L); fist(L) }
  // Oben breit, Taille schmal
  put(c, res, tone + 'rumpf' + kT, TORSO(skin, -98), { dir, warp: (x, y) => [x * mix(1 + (kT - 1) * .3, kT, Math.max(0, Math.min(1, (-y - 105) / 75))), y] })
  put(c, res, tone + 'kopf' + (mad('stack') ? 'v' : ''), HEAD(skin, mad('stack')))
  if (front) draw(L)
  draw(R)
  if (iron) { const [x, y] = grip(R), [u, v] = grip(L); at(c, both ? (x + u) / 2 : x, both ? (y + v) / 2 : y, 0, () => { c.scale(ik, ik); put(c, res * ik, iron, IRON[iron]) }) }
  if (front) fist(L)
  fist(R)
  c.restore()
}

// ---------- Schlurfer ----------
const Z = SKIN.zombie, HATS = [['#ffcc2b', '#d99a10'], ['#d9527e', '#a02f57'], ['#2f6fde', '#1d489c'], ['#f08a1d', '#b55f0b']]
const SHIRTS = [['#e6dfcd', '#b3a98f', '#2f6fde', 'NEUES JAHR', 'NEUES ICH'], ['#8fa3c7', '#61749a', '#fff6df', 'AB HEUTE', 'JEDEN TAG'], ['#b794c4', '#856393', '#fff6df', 'NUR MAL', 'GUCKEN']]
const JEAN = rip => part('M-18,-4 L18,-4 C20,28 16,58 12,82 L6,88 L1,81 L-6,89 L-12,81 L-20,86 C-24,58 -22,24 -18,-4Z', '#54688c', [fl('M-28,-8 L-8,-8 C-14,28 -14,58 -10,92 L-30,92Z', '#37486a'), ...(rip ? [part('M-12,34 L6,31 L9,44 L3,50 L-10,46Z', Z[1], [ln('M-10,38 L6,36 M-9,43 L5,42', 1.8, '#d8e0ee')], 2.4)] : []), ln('M2,10 C6,14 10,16 14,16 M-14,62 C-8,66 0,66 6,62', 2, '#263350')])
const ZLEG = [[part('M-15,80 L5,80 C7,92 20,94 27,102 C31,106 30,112 26,112 L-20,112 C-22,100 -19,90 -15,80Z', Z[0], [fl('M-26,78 L-9,78 C-13,92 -13,102 -11,114 L-26,114Z', Z[1]), ln('M12,104 L12,112 M19,103 L19,112', 2.2), fl('M-12,88 L4,85 L5,91 L-12,95Z', '#a5141c')]), JEAN(true)],
  [q => SHOE('#d8d4c6', '#a39e8b')[0]({ ...q, w: d => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${x},${+y + 46}`) }), JEAN(false)]]
const ZARM = [part('M-14,-10 C-20,20 -13,40 -14,52 C-16,66 -11,84 -9,98 L11,98 C12,82 17,64 13,48 C12,30 18,8 15,-8 C8,-16 -8,-16 -14,-10Z', Z[0], [fl('M-24,-16 L-6,-16 C-8,30 -8,66 -2,100 L-24,100Z', Z[1]), fl('M6,50 C12,58 11,72 7,80 C4,70 3,58 6,50Z', Z[2]), fl('M-4,60 C2,58 5,66 1,71 C-5,69 -7,64 -4,60Z', '#a5141c'), ln('M-4,80 L7,86 M-1,77 L-3,84 M5,80 L3,88', 2.2, '#3c1a14')])]
// Klauenhand, 0,0 ist das Handgelenk: lange krumme Finger mit Nägeln
const CLAW = ['M-8,10 C-14,24 -15,34 -9,43', 'M-2,14 C-4,30 -3,40 2,49', 'M5,14 C8,28 9,38 11,46', 'M10,10 C18,20 20,30 19,37', 'M-8,6 C-18,8 -23,16 -21,25']
const ZHAND = [q => { fingers(CLAW, 7.5, Z[0])(q); const p = ell(1, 7, 12, 13); q.rec(p); q.c.fillStyle = q.white ? '#fff' : Z[0]; q.c.fill(new Path2D(p)) },
  fl('M-11,2 C-13,12 -9,20 -4,20 C-7,12 -7,4 -6,-4Z', Z[1]), ln('M-1,20 L-2,13 M6,20 L5,13', 2, Z[1]), fl([[-9, 43], [2, 49], [11, 46], [19, 37], [-21, 25]].map(([x, y]) => ell(x, y, 3, 3.6)).join(' '), '#3f3320')]
const SLEEVE = ([a, b]) => [part('M-19,-12 C-24,8 -22,26 -20,40 L-12,34 L-5,43 L3,35 L11,42 L20,34 C22,18 22,2 18,-12 C8,-22 -10,-22 -19,-12Z', a, [fl('M-28,-24 L-8,-24 C-12,4 -12,24 -8,46 L-28,46Z', b), ln('M14,10 C10,14 6,15 2,14', 2, b)])]
const ZTORSO = ([a, b, t, l1, l2]) => [part('M-40,-198 C-22,-210 24,-210 42,-198 C48,-170 42,-130 42,-108 L34,-98 L28,-108 L18,-96 L8,-106 L-4,-95 L-14,-106 L-26,-97 L-38,-108 C-40,-140 -46,-170 -40,-198Z', a, [fl('M-52,-208 L-26,-208 C-34,-170 -28,-130 -22,-92 L-52,-92Z', b), text(l1, 2, -166, 16, t, -.07), text(l2, 3, -148, 16, t, -.07),
  fl('M18,-134 C30,-140 40,-130 36,-118 C40,-108 30,-104 26,-112 C16,-112 12,-126 18,-134Z', '#a5141c'), fl('M-14,-194 C-8,-198 0,-192 -4,-186 C-2,-178 -8,-176 -9,-184 C-16,-186 -18,-190 -14,-194Z', '#a5141c'),
  part('M-20,-130 L2,-134 L-2,-122 L4,-114 L-16,-112 L-12,-120Z', Z[1], [ln('M-14,-126 C-8,-128 -4,-128 0,-128 M-12,-118 C-6,-120 -2,-120 2,-118', 2.4, '#d9e3b8')], 2.4), ln('M36,-146 C32,-142 28,-140 22,-140', 2, b)])]
const HAT = ([a, b]) => { const r = ([x, y]) => [-10 + x * .96 + y * .28, -298 - x * .28 + y * .96].map(v => v.toFixed(1)).join(), d = s => s.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => r([+x, +y])) // schief aufgesetzt
  return [part(d('M-20,4 C-8,9 8,9 20,4 L2,-52Z'), a, [fl(d('M-24,8 L2,-56 L-6,12Z'), b), ...[[2, -10, 4], [-6, -22, 3], [6, -28, 3.4], [-10, -2, 3.6], [12, 0, 3.4]].map(([x, y, q], i) => fl(d(ell(x, y, q, q)), ['#fff', '#1fa37a', '#e3262e'][i % 3]))]), fingers([0, 1, 2].map(i => { const x = Math.cos(i * 1.05) * 9, y = Math.sin(i * 1.05) * 9; return d(`M${2 - x},${-53 - y} L${2 + x},${-53 + y}`) }), 3.4, '#fff')] }
const ZHEAD = hat => [part('M-12,-226 L20,-226 L22,-202 C10,-194 -4,-194 -16,-202Z', Z[0], [fl('M-18,-230 L28,-230 L22,-214 C8,-206 -4,-204 -14,-194Z', Z[1])]), part('M-32,-256 C-44,-264 -48,-248 -40,-244 L-44,-238 L-30,-238Z', Z[0], [ln('M-40,-254 C-37,-250 -36,-247 -36,-244', 2, Z[1])]),
  part('M-34,-278 C-38,-246 -28,-232 -12,-226 C-6,-210 22,-208 30,-222 C42,-236 42,-256 40,-280 C34,-304 -28,-304 -34,-278Z', Z[0], [fl('M-44,-300 L-18,-300 C-26,-254 -14,-236 -2,-228 L0,-206 L-44,-206Z', Z[1]), fl('M18,-294 C30,-290 35,-282 34,-276 C26,-278 20,-286 18,-294Z', Z[2]), fl('M28,-238 C34,-242 38,-236 34,-230 C28,-230 26,-234 28,-238Z', Z[1]), ln('M-26,-266 C-22,-262 -18,-260 -14,-260', 2, '#3f5724'), fl(ell(-1, -258, 13, 13) + ell(27, -258, 11, 12), '#4f6b31')]),
  part(ell(0, -259, 10.5, 11), '#fdf6c9', [fl(ell(3, -258, 3.4, 3.6), '#c0141c'), ln('M-8,-264 L-3,-261 M-8,-255 L-3,-257', 1.3, '#c0141c')], 3), part(ell(27, -257, 7.5, 8), '#fdf6c9', [fl(ell(28.5, -256, 2.8, 3), '#c0141c')], 3),
  ln('M-14,-272 C-4,-277 6,-274 11,-268 M19,-267 C25,-272 32,-272 37,-268', 4.5, '#3f5724'), fl('M13,-252 L10,-244 L15,-246 L19,-243 L17,-252Z', INK),
  part('M-8,-238 C6,-242 24,-242 34,-236 C34,-222 24,-215 12,-215 C0,-216 -8,-226 -8,-238Z', '#3c0a0e', [fl('M-6,-240 L2,-240 L0,-230Z M6,-242 L14,-242 L11,-232Z M22,-242 L30,-240 L26,-231Z M2,-214 L8,-214 L6,-223Z M16,-214 L24,-216 L20,-225Z', '#f2e8b8'), fl(ell(14, -217, 9, 4), '#b8404a')], 3.5), ln('M22,-217 C24,-208 22,-202 23,-196', 4, '#a5d86a'),
  fl('M-34,-280 C-30,-300 -10,-304 -2,-300 L-8,-292 L-2,-288 L-14,-284 L-18,-275 L-24,-282 L-34,-272Z', '#3a2a1e'), ln('M-31,-284 L-37,-270 M-25,-284 L-28,-270 M-14,-286 L-16,-276', 3, '#3a2a1e'),
  part('M8,-300 C20,-302 34,-296 38,-286 C32,-280 20,-280 12,-284 C6,-290 6,-296 8,-300Z', '#e58a96', [ln('M12,-294 C18,-298 20,-290 26,-292 C30,-294 32,-288 36,-288 M14,-287 C20,-286 24,-288 28,-284', 2.2, '#a8404e')], 3.5), ...(hat ? HAT(hat) : [])]

// pose: 0 bis STEPS - 1 läuft, sonst 'wind' (holt aus), 'rest' (hat zugeschlagen), 'stun'
const STEPS = 10, LOOKS = [[0, 0, true], [1, -1, false], [2, 1, false], [1, 2, true]] // Shirt, Hut, lässt einen Arm hängen
function drawSchlurfer(c, [si, hat, hang], pose, dir, white) {
  const T = pose / STEPS * TAU, s = pose >= 0 ? Math.sin(T) : 0
  c.scale(K * .95, K * .95); shade(c, 62); c.rotate(pose === 'wind' ? -dir * .2 : s * .05); c.scale(dir, 1); c.translate(0, -Math.abs(s) * 4)
  const res = resOf(c), o = { white }, limb = (x, y, a, hand, sleeve) => at(c, x, y, a, () => { at(c, 1, 96, hand, () => put(c, res, 'zhand', ZHAND, o)); put(c, res, 'zarm', ZARM, o); if (sleeve) put(c, res, 'zaermel' + si, SLEEVE(SHIRTS[si]), o) })
  const up = pose === 'wind' ? -2.3 : pose === 'rest' ? -.9 : -1.4 + s * .1
  for (const i of [0, 1]) at(c, i ? 20 : -20, -108, (i ? -s : s) * .32, () => put(c, res, 'zbein' + i, ZLEG[i], o))
  if (hang && pose !== 'wind') limb(-42, -184, .1 + s * .2, 0, true); else limb(4, -184, up + .22, .25)
  put(c, res, 'zrumpf' + si, ZTORSO(SHIRTS[si]), { white, dir })
  at(c, 0, -205, pose >= 0 ? Math.cos(T) * .06 : 0, () => { c.translate(0, 205); put(c, res, 'zkopf' + hat, ZHEAD(HATS[hat]), o) })
  limb(36, -182, up, -.25, true)
}
// Ganze Zombies als fertige Bilder, sonst ruckelt es bei großen Horden
function schlurfer(c, z, t) {
  const v = z.id * 97, look = Math.floor(v) % LOOKS.length, white = z.flash > 0, dir = z.dir < 0 ? -1 : 1, res = resOf(c)
  let pose = z.stun > 0 ? 'stun' : z.wind > 0 ? 'wind' : z.rest > .3 ? 'rest' : Math.floor(((t * 7 + v) / TAU % 1) * STEPS)
  if (white && pose >= 0) pose = pose < STEPS / 2 ? 2 : 7 // der Blitz ist kurz, zwei Bilder reichen
  const key = ['Z', look, pose, dir, white ? 1 : 0, res.toFixed(2)].join(), x = dir < 0 ? -58 : -36, y = -108, w = 94, h = 118; let b = store.get(key)
  if (!b) {
    b = document.createElement('canvas'); b.width = Math.ceil(w * res); b.height = Math.ceil(h * res)
    const g = b.getContext('2d'); g.scale(res, res); g.translate(-x, -y); drawSchlurfer(g, LOOKS[look], pose, dir, white)
    store.set(key, b)
  }
  if (z.stun > 0) c.rotate(Math.sin(t * 20) * .12)
  c.drawImage(b, x, y, b.width / res, b.height / res)
}
root.Figuren = { hero, schlurfer, store }
})(this)
