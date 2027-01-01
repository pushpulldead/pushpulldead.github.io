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
    if (store.size > 1200) store.clear() // alte Größen und Muskelstufen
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

// ---------- KNAX ----------
const ARM = (k, [a, b, h]) => ({
  up: [part('M18,-12 C10,-24 -22,-16 -22,18 C-29,38 -26,58 -16,70 C-10,82 9,82 14,68 C22,50 21,26 22,6Z', a, [fl('M-30,-20 C-14,-14 -16,8 -12,22 C-18,40 -12,56 -6,70 L-10,84 L-34,80Z', b), fl('M-4,-12 C8,-16 13,-4 9,8 C3,6 -3,0 -4,-12Z', h), fl('M5,26 C13,32 13,46 7,56 C1,46 1,34 5,26Z', h), ln('M-19,22 C-8,28 2,24 10,14'), ln('M-15,60 C-10,66 -4,66 0,62', 2.2, b)])],
  fore: [part('M-13,0 C-20,16 -12,32 -4,44 L18,44 C23,28 21,12 14,-2 C10,-11 -9,-11 -13,0Z', a, [fl('M-22,-8 L-7,-8 C-10,12 -4,30 2,46 L-22,46Z', b), fl('M8,2 C15,10 16,22 13,30 C8,22 6,10 8,2Z', h), ln('M2,4 C5,14 5,24 4,32', 2, b)]),
    part('M-8,31 L21,31 L20,42 L-5,42Z', '#fff', [fl('M-10,30 L0,30 L2,44 L-10,44Z', '#c9ccd4'), ln('M-8,36 L22,36', 1.8, '#e3262e')], 4)],
  // Faust von außen: Handrücken, vier Finger, Daumen innen. 0,0 ist das Handgelenk
  fist: [part('M-12,-3 C-20,4 -22,15 -19,23 C-19,33 -9,34 -8,26 C-7,35 3,35 4,27 C5,35 14,34 14,26 C16,32 24,30 23,20 C24,10 20,2 13,-3Z', a, [fl('M-26,-6 L-11,-6 C-15,8 -14,22 -9,36 L-26,36Z', b), fl('M-3,1 C6,-1 13,3 16,9 C9,11 1,9 -3,1Z', h), ln('M-8,27 L-8,18 M4,28 L4,18 M14,26 L13,17', 2.6), ln('M-15,15 C-12,12 -10,12 -8,15 M-5,14 C-2,11 1,11 3,14 M7,13 C9,11 12,11 14,14', 2, b)]),
    part('M12,0 C22,1 29,8 28,17 C27,25 18,27 15,21 C13,17 17,14 14,10Z', a, [fl('M20,20 C24,20 27,17 26,12 L32,12 L30,26 L18,26Z', b), ln('M21,10 C24,12 24,15 23,17', 2, h)], 4)],
})
const LEG = [a => [part('M-16,-8 C-25,12 -20,30 -13,44 L10,44 C13,28 16,12 14,-8Z', a[0], [fl('M-28,-10 L-10,-10 C-16,12 -10,28 -6,46 L-26,46Z', a[1]), fl('M5,2 C11,10 9,20 5,28 C3,20 2,10 5,2Z', a[2]), fl('M-26,28 L20,28 L20,46 L-26,46Z', '#fff'), fl('M-26,32 L20,32 L20,36 L-26,36Z', '#e3262e'), fl('M-26,28 L-12,28 L-8,46 L-26,46Z', '#1b1412', .15)])],
  [part('M-20,-16 C-25,8 -28,30 -27,47 L22,49 C23,28 23,6 20,-16Z', '#2b2f3a', [fl('M-30,-18 L-12,-18 C-16,8 -16,30 -15,52 L-32,52Z', '#171a22'), ln('M14,-6 C8,2 0,6 -8,6 M12,34 C6,38 -2,39 -8,38', 2.2, '#0e1016'), ln('M-26,42 L24,44', 2.4, '#e3262e')])]]
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = v => v * v * (3 - 2 * v), { sin, cos, PI } = Math
const xy = (d, f) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => f(+x, +y).map(v => v.toFixed(1)).join())

// ---------- KNAX von allen Seiten ----------
// Winkel f wie beim Zielen: 0 schaut nach rechts, PI/2 zum Betrachter, PI nach links, -PI/2 vom Betrachter weg.
// Ein Punkt am Körper hat l (zu seiner linken Hand) und d (nach vorn). Daraus wird die Stelle im Bild und die Tiefe.
const px = (f, d, l) => d * cos(f) + l * sin(f), pz = (f, d, l) => d * sin(f) - l * cos(f)
const turned = (f, R, flat) => x => px(f, flat * Math.sqrt(Math.max(0, R * R - x * x)), clamp(x, -R, R)) // wickelt eine Zeichnung um den Körper
// Der Schuh zeigt in Laufrichtung: e ist 1 von der Seite und 0 von vorn oder hinten
function shoe(f) {
  const e = Math.abs(cos(f)), to = sin(f) > 0 ? 1 - e : 0, t = 14 + 19 * e, b = 66 + 6 * to, back = sin(f) < -.5
  return [part(`M-13,40 L12,40 C${13 + 3 * e},50 ${t - 3},51 ${t},61 L${t},${b} L${-17 + 2 * to},${b} C-19,56 -16,48 -13,40Z`, '#e3262e', [fl(`M-20,${b - 9} L36,${b - 9} L36,76 L-20,76Z`, '#fff'), fl(`M-20,38 L-6,38 C-10,50 -10,54 -10,${b - 9} L-22,${b - 9}Z`, '#a5141c'),
    back ? ln('M-1,44 L-1,54', 4, '#fff') : ln(`M${-5 + 9 * e},46 L${6 + 7 * e},44 M${-5 + 12 * e},51 L${7 + 10 * e},49`, 2.4, '#fff')])]
}
function torso(a, f, kT) {
  const s = sin(f), k = Math.sqrt(s * s + .55 * cos(f) ** 2), front = s > -.15, wide = (x, y) => [x * mix(1 + (kT - 1) * .3, kT, clamp((-y - 105) / 75, 0, 1)), y] // oben breit, Taille schmal
  const out = d => xy(d, (x, y) => { const [u] = wide(x, y); return [u * k, y] })
  const on = (d, side = 1) => xy(d, (x, y) => { const [u] = wide(x, y), [R] = wide(y < -150 ? 53 : 42, y); return [side * turned(side > 0 ? f : -f, R, .74)(u), y] })
  const neck = front ? -182 : -199, mid = cos(f) * 7, word = (t, y, size, q, x) => q > .2 ? [g => { const c = g.c; c.save(); c.translate(x, 0); c.scale(q, 1); text(t, 0, y, size, '#fff', -.04)(g); c.restore() }] : []
  return [part(out('M-48,-206 C-30,-220 30,-220 48,-206 C58,-184 46,-146 38,-112 L-38,-112 C-46,-146 -58,-184 -48,-206Z'), a[0], [fl(out('M-62,-212 L-34,-216 C-44,-180 -34,-140 -26,-110 L-62,-108Z'), a[1]), ...(s > .2 ? [ln(on('M-2,-200 L-1,-186'), 2.4, a[1]), ln(on('M-26,-205 C-18,-199 -10,-198 -6,-200 M24,-205 C16,-199 8,-198 4,-200'), 2.2, a[1])] : [])]),
    part(xy(out('M-34,-213 C-30,-200 -16,-182 0,-182 C16,-182 30,-200 34,-213 L45,-208 C40,-188 46,-172 51,-166 C48,-144 41,-128 40,-98 C14,-91 -14,-91 -40,-98 C-41,-128 -48,-144 -51,-166 C-46,-172 -40,-188 -45,-208Z'), (x, y) => y === -182 ? [x + mid, neck] : [x, y]), '#e3262e', [
      fl(out('M-62,-216 L-38,-216 C-38,-180 -34,-140 -24,-88 L-62,-88Z'), '#a5141c'),
      ...(s > .05 ? [fl(on('M20,-180 C34,-176 40,-166 40,-156 C30,-152 18,-156 12,-162Z'), '#ff5a52'), ln(on('M0,-180 C2,-168 2,-160 0,-152 M-34,-160 C-24,-150 -10,-150 0,-156 C12,-150 28,-150 38,-162'), 2.4, '#7d0c14'), ln(on('M34,-130 C26,-124 18,-122 10,-122 M36,-116 C28,-111 20,-110 14,-110 M-34,-126 C-28,-120 -20,-118 -14,-118'), 2.2, '#7d0c14')]
        : [ln(out('M-26,-178 C-18,-166 -16,-156 -18,-146 M26,-178 C18,-166 16,-156 18,-146 M0,-140 C2,-128 1,-118 0,-108'), 2.4, '#7d0c14')]),
      ...word('PUSH', -129, 19, s, px(f, 30, 0)), ...word('KNAX', -158, 21, -s, px(f, -34, 0))])]
}
// Leichte Locken rund um den Kopf: [Winkel ab Gesicht, Abstand, Höhe, Radius]. Das Gesicht bleibt frei
const CURLS = [[12, -311, 16, 4, 0], [27, -302, 15, 7, 0], [34, -287, 13, 9, 0], [36, -269, 11, 9, 64], [35, -254, 10, 9, 100], [30, -241, 9, 8, 125]].flatMap(([R, y, r, n, free], ring) => Array.from({ length: n }, (_, i) => [(i + ring * .5) / n * TAU - PI, R, y, r]).filter(q => Math.abs(q[0]) >= free / 180 * PI))
const wave = ([x, y, r]) => { const p = (a, b) => (x + a * r).toFixed(1) + ',' + (y + b * r).toFixed(1); return `M${p(-.7, .5)} C${p(-.7, -.5)} ${p(.3, -.9)} ${p(.55, -.2)} C${p(.6, .2)} ${p(.2, .35)} ${p(.05, .1)}` }
const gloss = ([x, y, r]) => `M${(x - r * .3).toFixed(1)},${(y - r * .7).toFixed(1)} C${(x + r * .2).toFixed(1)},${(y - r * .9).toFixed(1)} ${(x + r * .6).toFixed(1)},${(y - r * .6).toFixed(1)} ${(x + r * .75).toFixed(1)},${(y - r * .1).toFixed(1)}`
const hair = l => l.length ? [blobs(l.map(([x, y, r]) => ell(x, y, r, r)), '#63391b'), ln(l.map(wave).join(' '), 2.1, '#3a1e0b'), ln(l.filter(q => q[2] > 12 && q[1] < -284).map(gloss).join(' ') || 'M0,-300', 2.6, '#9a6634')] : []
function head(a, f, look, veins) {
  const s = sin(f), q = cos(f), all = CURLS.map(([w, R, y, r]) => ({ c: [px(f, R * cos(w), R * sin(w)), y, r], z: pz(f, R * cos(w), R * sin(w)) })).sort((u, v) => u.z - v.z)
  const on = turned(f, 36, .8), m = d => xy(d, (x, y) => [on(x - 13), y + look * 4]), jaw = d => xy(d, (x, y) => [x + q * 9 * clamp((y + 262) / 30, 0, 1), y]), see = s > .02
  const eye = (l, rx, ry) => { const z = pz(f, 32, l) / 34; if (z < .12) return []; const x = on(l), n = clamp(z * 1.15, .35, 1), y = -260 + look * 4, lx = q * 3.2, ly = 1 + look * 3
    return [part(ell(x, y, rx * n, ry), '#fff', [fl(ell(x + lx * n, y + ly, 5 * n, 6), '#7a4520'), fl(ell(x + lx * n, y + ly, 2.7 * n, 3.4), INK), fl(ell(x + lx * n + 1.4, y + ly - 2.6, 1.5, 1.7), '#fff')], 3)] }
  const ear = l => { const z = pz(f, -4, l); return z < -12 ? [] : [part(ell(px(f, -4, l), -252, 5 + 3 * Math.abs(s), 9), a[0], [ln(`M${(px(f, -4, l) - 2).toFixed(1)},-257 C${(px(f, -4, l) + 2).toFixed(1)},-254 ${(px(f, -4, l) + 1).toFixed(1)},-251 ${(px(f, -4, l) - 1).toFixed(1)},-248`, 2, a[1])])] }
  return [...hair(all.filter(u => u.z < 0).map(u => u.c)),
    part(xy('M-18,-232 L18,-232 L23,-206 C10,-196 -10,-196 -23,-206Z', (x, y) => [x - q * 3, y]), a[0], [fl('M-30,-238 L32,-238 L26,-220 C10,-212 -8,-212 -24,-202Z', a[1])]),
    part(jaw('M-35,-282 C-38,-250 -27,-226 0,-218 C27,-226 38,-250 35,-282 C32,-306 -32,-306 -35,-282Z'), a[0], [fl(jaw('M-44,-300 L-20,-300 C-26,-256 -18,-230 8,-214 L-44,-214Z'), a[1]),
      ...(see ? [fl(m('M-30,-244 C-10,-236 30,-236 56,-244 L44,-210 L-16,-210Z'), '#8a5a3c', .36), ...eye(-12.5, 9.5, 10), ...eye(12.5, 9.5, 10), ln(m('M-10,-273 C-4,-277 4,-275 8,-270'), 5.5, '#3a1e0b'), ln(m('M19,-270 C23,-275 31,-277 37,-273'), 5.5, '#3a1e0b'), ln(m('M14,-258 C18,-250 18,-247 11,-246'), 2.8),
        part(m('M-2,-238 C7,-234 20,-234 29,-240 C27,-229 18,-225 11,-226 C4,-228 -1,-232 -2,-238Z'), '#7d0c14', [fl(m('M-4,-241 L33,-243 L29,-234 C20,-230 7,-230 -2,-234Z'), '#fff'), ln(m('M8,-239 L8,-232 M18,-239 L18,-232'), 1.3, '#aaa')], 3),
        ...(veins ? [ln(m('M-14,-278 L-9,-272 L-11,-266 M38,-278 L34,-272 L37,-267'), 2, '#a5141c'), ln(m('M-8,-246 L-7,-246 M-4,-236 L-3,-236 M33,-240 L34,-240'), 4, '#b3141c')] : [])] : [])]),
    ...ear(-35), ...ear(35), ...hair(all.filter(u => u.z >= 0).map(u => u.c))]
}
const PLATE = (x, w, h, col, hi) => part(`M${x - w},${-h} L${x + w},${-h} L${x + w},${h} L${x - w},${h}Z`, col, [fl(`M${x - w},${-h} L${x - w * .3},${-h} L${x - w * .3},${h} L${x - w},${h}Z`, hi)])
const ROD = (l, w) => [ln(`M${-l},0 L${l},0`, w + 8), ln(`M${-l},0 L${l},0`, w, '#c9ccd4'), ln(`M${-l},-1.5 L${l},-1.5`, 1.6, '#fff')]
const IRON = { kurz: [...ROD(30, 6), ...[-1, 1].flatMap(s => [PLATE(s * 21, 6, 22, '#4a4d55', '#7c808a'), PLATE(s * 32, 4.5, 15, '#33363d', '#62666f')])],
  lang: [...ROD(128, 6), ...[-1, 1].flatMap(s => [PLATE(s * 100, 6, 52, '#e3262e', '#ff6a5f'), PLATE(s * 113, 5, 36, '#2f6fde', '#7ba6f2')])] }
const BAR = [null, ['kurz', .8], ['kurz', 1.1], ['kurz', 1.5], ['kurz', 2], ['lang', 1]] // wächst mit jeder Stufe
const K = .267
// Schlag: schnellt vor, bleibt kurz stehen, kommt weich zurück. u läuft von 0 bis 1
const punch = u => u >= 1 || u < 0 ? 0 : u < .2 ? 1 - (1 - u / .2) ** 3 : u < .34 ? 1 : 1 - smooth((u - .34) / .66)

const diff = (a, b) => { const d = (a - b) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d }
// Dreht weiter Richtung Ziel. Bei einer halben Drehung geht es vorn herum, damit man das Gesicht sieht
function swivel(from, to, k) { let d = diff(to, from); if (Math.abs(d) > 2.4 && sin(from + d / 2) < 0) d -= Math.sign(d) * TAU; return diff(from + d * k, 0) }
// Von der Seite zeigen wir ihn halb von vorn, das sieht besser aus als ein reines Profil
const view = f => { const r = cos(f) >= 0, a = r ? diff(f, 0) : diff(PI - f, 0), v = a >= 0 ? .86 + (PI / 2 - .86) * a / (PI / 2) : .86 + (PI / 2 + .86) * a / (PI / 2); return r ? v : PI - v }

// Merkt sich von Bild zu Bild, wie sich die Figur bewegt, damit Haltungen ineinander übergehen
const newMotion = () => ({ x: 0, y: 0, t: -1, gait: 0, amp: 0, face: 0, legs: 0, body: 0, hit: 9, dur: .4, swing: 0, guard: 0, kickA: 0 })
function track(m, p, t) {
  const first = m.t < 0 || t < m.t, dt = first ? 0 : Math.min(.1, t - m.t), d = dt ? Math.hypot(p.x - m.x, p.y - m.y) : 0, ease = v => first ? 1 : 1 - Math.exp(-v * dt)
  m.gait += Math.min(d, 14) * .062 // Schritte passen zur Strecke, so rutschen die Füße nicht
  m.amp += ((dt && p.moving ? Math.min(1, d / dt / 150) : 0) - m.amp) * ease(16)
  m.face = swivel(m.face, p.face, ease(22))
  m.legs = swivel(m.legs, p.moving ? Math.atan2(p.dy, p.dx) : p.face, ease(p.moving ? 16 : 9)) // Füße zeigen dahin, wo er hinläuft
  m.body = swivel(m.body, m.legs + clamp(diff(p.face, m.legs), -1.9, 1.9), ease(18)) // der Oberkörper zielt mit, soweit die Hüfte mitmacht
  if (p.swing > m.swing + .01) { m.hit = 0; m.dur = clamp(p.atk, .14, .5); m.guard = 1.6 } else { m.hit += dt; m.guard = Math.max(0, m.guard - dt) }
  m.swing = p.swing; m.x = p.x; m.y = p.y; m.t = t
  return { gait: m.gait, amp: m.amp, face: m.face, legs: m.legs, body: m.body, aim: p.face, kickA: m.kickA, hit: m.hit / m.dur, guard: Math.min(1, m.guard * 2) }
}

// s: Werte der Figur, o: Haltung { face, legs, body, aim, t, gait, amp, hit, side, guard, kick, kickA, boost, dead, flex }
function hero(c, s, o) {
  const mad = id => s.crazy.includes(id), g = o.boost ? 1.12 : 1, tone = o.boost || mad('stack') ? 'rot' : 'normal', skin = SKIN[tone]
  const kA = snap(clamp((.85 + .08 * s.arms + .02 * s.back) * g, .7, 2)), kT = snap(Math.min(1.8, (.9 + .07 * s.back + .03 * s.arms) * g)), kL = snap(Math.min(1.8, .88 + .08 * s.legs)), kF = snap(.85 + .25 * kA)
  const [iron, ik] = !o.flex && !mad('kran') && (mad('ego') ? ['lang', 1.7] : BAR[s.bar]) || [], both = iron === 'lang'
  const face = o.face ?? .9, legs = o.legs ?? face, body = o.body ?? face, aim = o.aim ?? face
  const amp = o.amp || 0, ph = o.gait || 0, sn = sin(ph), cs = cos(ph), u = o.hit ?? 9, hit = punch(u), ku = o.kick || 0, kick = ku > 0 ? sin(ku * PI) ** .6 : 0, guard = (o.guard || 0) * (1 - amp * .35), air = sin((o.t || 0) * 2.6), still = 1 - amp
  const mine = iron ? -1 : o.side ? 1 : -1 // Arm, der schlägt: -1 rechts, 1 links
  // Winkel der Gelenke. Das Knie beugt sich, während das Bein nach vorn schwingt, und ist beim Auftreten fast gestreckt
  const stride = (q, w, lead) => ({ a: amp * (-.78 * q - .12) + still * hit * (lead ? -.3 : .22) + still * guard * (lead ? -.14 : .1), b: amp * (.2 + 1.25 * Math.max(0, w) ** 1.3 + .25 * Math.max(0, -q)) + still * (hit * .25 + guard * .14), f: amp * (-.25 * Math.max(0, q) + .55 * Math.max(0, -q)), dir: legs })
  const R = stride(-sn, -cs, false), L = stride(sn, cs, true)
  if (kick) { R.a = R.a * (1 - kick) - 1.6 * kick; R.b = 1.7 * Math.max(0, 1 - ku * 3) * kick; R.f = -.2 * kick; R.dir = o.kickA; L.b += .25 * kick }
  const low = l => 48 * cos(l.a) + 62 * cos(l.a + l.b), sole = Math.max(low(L), kick ? 0 : low(R)), hop = amp * 7 * Math.max(0, cos(2 * ph)) // kurze Flugphase
  c.save(); c.scale(K, K); shade(c, 46 * kT + 24 - hop); if (o.dead) c.rotate(.5)
  const res = resOf(c), wide = k => (x, y) => [x * k, y], push = hit * (both ? 5 : 11) * still
  // Ein Glied zwischen zwei Gelenken: aus der Richtung im Raum wird Drehung und Länge im Bild
  const bone = (x, y, z, len, dx, dy, dz) => ({ x, y, z: z + dz / 2, r: Math.atan2(-dx, dy), st: Math.max(.3, Math.hypot(dx, dy) / len), ex: x + dx, ey: y + dy, ez: z + dz })
  const swing = (len, ang, dir, tip) => { const d = -sin(ang) * len; return [d * cos(dir), cos(ang) * len + d * sin(dir) * tip, d * sin(dir)] }
  const show = (b, m, k, key, list, warp) => at(c, b.x, b.y, b.r, () => { c.scale(m * k, b.st * k); put(c, res, key, list, { warp }) })
  c.translate(push * cos(aim), 110 - sole - hop + push * .5 * sin(aim))
  const hip = view(legs), hx = 23 * (.5 + .5 * kL)
  const leg = (l, q) => {
    const up = bone(px(hip, 0, l * hx), -110 + pz(hip, 0, l * hx) * .12, pz(hip, 0, l * hx), 48, ...swing(48, q.a, q.dir, .3)), lo = bone(up.ex, up.ey, up.ez, 42, ...swing(42, q.a + q.b, q.dir, .3)), m = cos(q.dir) < 0 ? -1 : 1, toe = Math.round(q.dir / (PI / 8))
    return { z: lo.z + up.z, f: () => {
      at(c, lo.ex, lo.ey, lo.r * .7 + q.f * cos(q.dir), () => { c.scale(m, 1); c.translate(2, -42); put(c, res, 'schuh' + (toe + 16) % 16, shoe(toe * PI / 8)) })
      show(lo, m, 1, tone + 'wade' + kL, LEG[0](skin), (x, y) => [x * (y < 38 ? kL : mix(kL, 1, .7)), y]); show(up, m, 1, 'hose' + kL, LEG[1], wide(kL))
    } }
  }
  for (const q of [leg(-1, R), leg(1, L)].sort((a, b) => a.z - b.z)) q.f()
  // Oberkörper lehnt sich in die Laufrichtung und in den Schlag und dreht die schlagende Schulter nach vorn
  c.translate(0, -106); c.rotate(amp * .15 * cos(legs) + hit * (both ? .2 : .13) * cos(aim) - kick * .28 * cos(o.kickA || 0)); c.translate(0, 106 + still * air * .8 + amp * .1 * 40 * Math.max(0, sin(legs)))
  const chest = view(body) + amp * sn * .22 + mine * hit * (iron ? .2 : .5) * (both ? 0 : 1), step = PI / 16, cf = Math.round(chest / step), hf = Math.round(view(face) / step), look = Math.round(sin(face) * 3) / 3
  const A = ARM(kA, skin), fast = u >= 1 ? 1 : 1 - (1 - clamp(u / .3, 0, 1)) ** 3, leave = smooth(clamp((u - .4) / .6, 0, 1)) // Eisen: großer Bogen, dann zurück
  const sx = 42 * kT + 9 * kA
  const arm = l => { // l: -1 rechter Arm, 1 linker Arm
    const on = both || l === mine, h = on ? hit : 0, q = l > 0 ? -sn : sn // Arme schwingen gegen die Beine
    let a = mix(both ? -.3 : -.06 + air * .025, both ? -.35 + q * .12 : -q * .85 + .1, amp), b = mix(both ? -1 : -.22, both ? -1.05 : -1.35 - q * .4, amp), dir = body, st = 1, out = .1
    if (!both) { const gk = guard * (iron && l < 0 ? .55 : 1); a = mix(a, -.5 + air * .03, gk); b = mix(b, -1.95, gk) }
    if (iron && on && u < 1) { // abwechselnd von oben und von unten
      const rise = o.side && !both, w = mix(rise ? .5 : -2.75, rise ? -2.3 : -.35, fast)
      a = mix(w, a, leave); b = mix(-.25, b, leave); st = 1 + .1 * hit; dir = swivel(aim, body, leave)
    } else if (on) { a = mix(a, -1.5, h); b = mix(b, -.04, h); st = 1 + .16 * h; out *= 1 - h; dir = swivel(body, aim, Math.min(1, h * 1.6)) } else { a += .45 * hit; b -= .25 * hit }
    const x = px(chest, 0, l * sx), z = pz(chest, 0, l * sx), y = -192 + z * .1, side = (len, k) => [px(chest, 0, l * len * k), pz(chest, 0, l * len * k) * .1, pz(chest, 0, l * len * k)]
    const add = (v, w) => v.map((n, i) => n + w[i])
    const up = o.flex ? bone(x, y, z, 68, ...add(side(68, .98), [0, 4 - air * 3, 0])) : bone(x, y, z, 68, ...add(swing(68 * st, a, dir, .55), side(68, out)))
    const lo = o.flex ? bone(up.ex, up.ey, up.ez, 42, ...add(side(42, .1 - air * .08), [0, -42, 0])) : bone(up.ex, up.ey, up.ez, 42, ...add(swing(42 * st, a + b, dir, .55), side(42, both ? -out : 0)))
    const reach = Math.abs(lo.ex - lo.x) > 24, m = o.flex ? (x < 0 ? 1 : -1) : reach ? (lo.ex > lo.x ? 1 : -1) : x < 0 ? 1 : -1 // Daumen innen, beim Strecken oben
    const near = 1 + clamp(lo.ez, -60, 90) / 90 * .18, hand = { x: lo.ex + cos(lo.r) * 6 * kA * m, y: lo.ey + sin(lo.r) * 6 * kA * m, r: lo.r, st: 1 }, kf = (1 + (iron ? 0 : .2 * h)) * near
    return { z: up.z + lo.z + 4, hand, kf, grip: [hand.x - sin(lo.r) * 15 * kF * near, hand.y + cos(lo.r) * 15 * kF * near],
      f: () => { show(lo, m, 1, tone + 'unterarm' + kA, A.fore, wide(kA)); show(up, m, 1, tone + 'oberarm' + kA, A.up, wide(kA)) }, fist: () => show(hand, m, kf, tone + 'faust' + kF, A.fist, (x, y) => [x * kF, y * kF]) }
  }
  const r = arm(-1), l = arm(1), list = [{ z: 0, f: () => {
    put(c, res, tone + 'rumpf' + kT + '_' + cf, torso(skin, cf * step, kT))
    at(c, 0, -206, -amp * .1 * cos(legs) + amp * cs * .03, () => { c.translate(cos(face) * (3 + hit * 4), 206 + amp * sin(2 * ph) * 2 + look * 2); put(c, res, tone + 'kopf' + (mad('stack') ? 'v' : '') + hf + '_' + look.toFixed(1), head(skin, hf * step, look, mad('stack'))) })
  } }]
  if (both) { // Die Stange liegt quer vor dem Körper in beiden Händen
    const [x, y] = r.grip, [v, w] = l.grip, bx = sin(chest), by = -cos(chest) * .4, len = Math.max(.3, Math.hypot(bx, by))
    list.push({ z: r.z + l.z, f: () => { r.f(); l.f(); at(c, (x + v) / 2, (y + w) / 2, Math.atan2(by, bx), () => { c.scale(ik * len, ik); put(c, res * ik, iron, IRON[iron]) }); r.fist(); l.fist() } })
  } else for (const q of [r, l]) list.push({ z: q.z, f: () => { q.f(); if (iron && q === r) at(c, ...q.grip, q.hand.r, () => { c.scale(ik, ik); put(c, res * ik, iron, IRON[iron]) }); q.fist() } })
  for (const q of list.sort((a, b) => a.z - b.z)) q.f()
  c.restore()
}

// ---------- Schlurfer ----------
const Z = SKIN.zombie, HATS = [['#ffcc2b', '#d99a10'], ['#d9527e', '#a02f57'], ['#2f6fde', '#1d489c'], ['#f08a1d', '#b55f0b']]
const SHIRTS = [['#e6dfcd', '#b3a98f', '#2f6fde', 'NEUES JAHR', 'NEUES ICH'], ['#8fa3c7', '#61749a', '#fff6df', 'AB HEUTE', 'JEDEN TAG'], ['#b794c4', '#856393', '#fff6df', 'NUR MAL', 'GUCKEN']]
const THIGH = rip => [part('M-18,-6 L18,-6 C21,12 19,30 17,42 C10,52 -12,52 -18,42 C-21,26 -21,8 -18,-6Z', '#54688c', [fl('M-28,-8 L-8,-8 C-13,14 -13,34 -10,56 L-30,56Z', '#37486a'), ...(rip ? [part('M-10,18 L8,15 L11,28 L5,34 L-8,30Z', Z[1], [ln('M-8,22 L8,20 M-7,27 L7,26', 1.8, '#d8e0ee')], 2.4)] : []), ln('M2,8 C6,12 10,14 14,14', 2, '#263350')])]
const SHIN = part('M-17,34 L16,34 C18,54 14,70 12,82 L6,88 L1,81 L-6,89 L-12,81 L-20,86 C-22,66 -21,50 -17,34Z', '#54688c', [fl('M-30,30 L-9,30 C-12,52 -12,72 -10,92 L-30,92Z', '#37486a'), ln('M-14,58 C-8,62 0,62 6,58 M-12,72 C-6,75 0,75 5,72', 2, '#263350')])
// Je Bein: Oberschenkel, dann Unterschenkel samt Fuß (einer barfuß, einer mit Schuh)
const ZLEG = [[THIGH(true), [part('M-15,80 L5,80 C7,92 20,94 27,102 C31,106 30,112 26,112 L-20,112 C-22,100 -19,90 -15,80Z', Z[0], [fl('M-26,78 L-9,78 C-13,92 -13,102 -11,114 L-26,114Z', Z[1]), ln('M12,104 L12,112 M19,103 L19,112', 2.2), fl('M-12,88 L4,85 L5,91 L-12,95Z', '#a5141c')]), SHIN]],
  [THIGH(false), [q => SHOE('#d8d4c6', '#a39e8b')[0]({ ...q, w: d => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${x},${+y + 46}`) }), SHIN]]]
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

// pose: 0 bis STEPS - 1 läuft, w0 bis w3 holt aus, s0 bis s6 schlägt zu, 'stun' ist betäubt
const STEPS = 16, LOOKS = [[0, 0, true], [1, -1, false], [2, 1, false], [1, 2, true]] // Shirt, Hut, lässt einen Arm hängen
function drawSchlurfer(c, [si, hat, hang], pose, dir, white) {
  const walk = pose >= 0, T = walk ? pose / STEPS * TAU : 0, s = Math.sin(T), cs = Math.cos(T), n = +String(pose)[1]
  const wind = pose[0] === 'w' ? 1 - (1 - (n + 1) / 4) ** 2 : 0, hit = pose === 'stun' || walk || pose[0] === 'w' ? 0 : [.75, 1, .95, .75, .5, .25, .1][n]
  // Ein Bein tritt auf, das andere zieht er mit gebeugtem Knie nach
  const legs = [{ a: walk ? .5 * s - .06 : .12 + hit * .2, b: walk ? .1 + .5 * Math.max(0, -cs) : .1 }, { a: walk ? -.5 * s - .06 : -.16 - hit * .2, b: walk ? .12 + .95 * Math.max(0, cs) : .14 + hit * .2 }]
  const sole = Math.max(...legs.map(l => 42 * Math.cos(l.a) + 68 * Math.cos(l.a + l.b))), lean = .07 + (walk ? .06 * Math.sin(2 * T) : 0) - wind * .3 + hit * .26
  c.scale(K * .95, K * .95); shade(c, 62); c.scale(dir, 1); c.translate(hit * 10 - wind * 5, 110 - sole)
  const res = resOf(c), o = { white }, limb = (x, y, a, hand, sleeve) => at(c, x, y, a, () => { at(c, 1, 96, hand, () => put(c, res, 'zhand', ZHAND, o)); put(c, res, 'zarm', ZARM, o); if (sleeve) put(c, res, 'zaermel' + si, SLEEVE(SHIRTS[si]), o) })
  for (const i of [0, 1]) at(c, i ? 20 : -20, -108, legs[i].a, () => { at(c, 0, 42, legs[i].b, () => { c.translate(0, -42); put(c, res, 'zschienbein' + i, ZLEG[i][1], o) }); put(c, res, 'zschenkel' + i, ZLEG[i][0], o) })
  c.translate(0, -104); c.rotate(lean); c.translate(0, 104)
  const up = (w, d) => hit ? mix(-1.35, -.75, hit) : -1.38 - wind * 1.15 + (walk ? .16 * Math.sin(2 * T + d) * w : 0)
  if (hang && !wind && !hit) limb(-42, -184, .1 + s * -.42, -.15, true); else limb(4, -184, up(1, 1.8) + .22, .25 + (walk ? .2 * Math.sin(2 * T + .6) : 0))
  put(c, res, 'zrumpf' + si, ZTORSO(SHIRTS[si]), { white, dir })
  at(c, 0, -205, (walk ? .12 * Math.sin(T - .7) : 0) - lean * .5 + hit * .12, () => { c.translate(0, 205); put(c, res, 'zkopf' + hat, ZHEAD(HATS[hat]), o) }) // Kopf schlackert hinterher
  limb(36, -182, up(1, 0), -.25 + (walk ? .25 * Math.sin(2 * T - 1) : 0) - wind * .3 + hit * .5, true)
}
// Ganze Zombies als fertige Bilder, sonst ruckelt es bei großen Horden
function schlurfer(c, z, t) {
  const v = z.id * 97, look = Math.floor(v) % LOOKS.length, white = z.flash > 0, dir = z.dir < 0 ? -1 : 1, res = resOf(c)
  let pose = z.stun > 0 ? 'stun' : z.wind > 0 ? 'w' + clamp(Math.floor((.4 - z.wind) * 10), 0, 3) : z.rest > .06 ? 's' + clamp(Math.floor((.55 - z.rest) * 14), 0, 6) : Math.floor(((t * 9 + v) / TAU % 1) * STEPS)
  if (white && pose >= 0) pose = pose < STEPS / 2 ? 4 : 12 // der Blitz ist kurz, zwei Bilder reichen
  const key = ['Z', look, pose, dir, white ? 1 : 0, res.toFixed(2)].join(), x = dir < 0 ? -66 : -40, y = -110, w = 106, h = 120; let b = store.get(key)
  if (!b) {
    b = document.createElement('canvas'); b.width = Math.ceil(w * res); b.height = Math.ceil(h * res)
    const g = b.getContext('2d'); g.scale(res, res); g.translate(-x, -y); drawSchlurfer(g, LOOKS[look], pose, dir, white)
    store.set(key, b)
  }
  if (z.stun > 0) c.rotate(Math.sin(t * 20) * .12)
  c.drawImage(b, x, y, b.width / res, b.height / res)
}
root.Figuren = { hero, schlurfer, newMotion, track, store }
})(this)
