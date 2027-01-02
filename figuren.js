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
    const k = 2 ** (step / 3), b = [1e9, 1e9, -1e9, -1e9], cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true })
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
function shoe(f, col = '#e3262e', dark = '#a5141c') {
  const e = Math.abs(cos(f)), to = sin(f) > 0 ? 1 - e : 0, t = 14 + 19 * e, b = 66 + 6 * to, back = sin(f) < -.5
  return [part(`M-13,40 L12,40 C${13 + 3 * e},50 ${t - 3},51 ${t},61 L${t},${b} L${-17 + 2 * to},${b} C-19,56 -16,48 -13,40Z`, col, [fl(`M-20,${b - 9} L36,${b - 9} L36,76 L-20,76Z`, '#fff'), fl(`M-20,38 L-6,38 C-10,50 -10,54 -10,${b - 9} L-22,${b - 9}Z`, dark),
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
      ...(see ? [fl(m('M-30,-244 C-10,-236 30,-236 56,-244 L44,-210 L-16,-210Z'), '#8a5a3c', .36), ...eye(-12.5, 9.5, 10), ...eye(12.5, 9.5, 10), ln(m(veins === 'wut' ? 'M-15,-279 L9,-266 M17,-266 L41,-279' : 'M-10,-273 C-4,-277 4,-275 8,-270 M19,-270 C23,-275 31,-277 37,-273'), veins === 'wut' ? 7 : 5.5, '#3a1e0b'), ln(m('M14,-258 C18,-250 18,-247 11,-246'), 2.8),
        ...(veins === 'wut' ? [part(m('M-5,-243 C6,-247 22,-247 32,-243 C34,-228 24,-221 13,-221 C3,-221 -7,-228 -5,-243Z'), '#7d0c14', [fl(m('M-8,-250 L36,-250 L34,-237 L-6,-237Z M-2,-218 L28,-218 L27,-227 L0,-227Z'), '#fff'), ln(m('M4,-247 L4,-237 M13,-247 L13,-237 M22,-247 L22,-237'), 1.5, '#aaa')], 3.5)]
          : [part(m('M-2,-238 C7,-234 20,-234 29,-240 C27,-229 18,-225 11,-226 C4,-228 -1,-232 -2,-238Z'), '#7d0c14', [fl(m('M-4,-241 L33,-243 L29,-234 C20,-230 7,-230 -2,-234Z'), '#fff'), ln(m('M8,-239 L8,-232 M18,-239 L18,-232'), 1.3, '#aaa')], 3)]),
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
const newMotion = () => ({ x: 0, y: 0, t: -1, gait: 0, amp: 0, face: 0, legs: 0, body: 0, hit: 9, dur: .4, swing: 0, guard: 0, kickA: 0, hurl: 0 })
function track(m, p, t) {
  const first = m.t < 0 || t < m.t, dt = first ? 0 : Math.min(.1, t - m.t), d = dt ? Math.hypot(p.x - m.x, p.y - m.y) : 0, ease = v => first ? 1 : 1 - Math.exp(-v * dt)
  m.gait += Math.min(d, 14) * .062 // Schritte passen zur Strecke, so rutschen die Füße nicht
  m.amp += ((dt && p.moving ? Math.min(1, d / dt / 150) : 0) - m.amp) * ease(16)
  m.face = swivel(m.face, p.face, ease(22))
  m.legs = swivel(m.legs, p.moving ? Math.atan2(p.dy, p.dx) : p.face, ease(p.moving ? 16 : 9)) // Füße zeigen dahin, wo er hinläuft
  m.body = swivel(m.body, m.legs + clamp(diff(p.face, m.legs), -1.9, 1.9), ease(18)) // der Oberkörper zielt mit, soweit die Hüfte mitmacht
  if (p.swing > m.swing + .01) { m.hit = 0; m.dur = clamp(p.atk, .14, .5); m.guard = 1.6 } else if (p.quit > 0 && p.hurl > m.hurl) { m.hit = 0; m.dur = .36 } else { m.hit += dt; m.guard = Math.max(0, m.guard - dt) }
  m.hurl = p.hurl; m.swing = p.swing; m.x = p.x; m.y = p.y; m.t = t
  return { gait: m.gait, amp: m.amp, face: m.face, legs: m.legs, body: m.body, aim: p.quit > 0 && p.swing <= 0 ? p.hurlA : p.face, rage: p.quit > 0, kickA: m.kickA, hit: m.hit / m.dur, guard: Math.min(1, m.guard * 2) }
}

// s: Werte der Figur, o: Haltung { face, legs, body, aim, t, gait, amp, hit, side, guard, kick, kickA, boost, dead, flex }
function hero(c, s, o) {
  const mad = id => s.crazy.includes(id), g = o.boost ? 1.12 : 1, W = WHO[o.who] || WHO.knax, tone = W.key + (o.boost || o.rage || mad('stack') ? 'rot' : 'normal'), skin = o.boost || o.rage || mad('stack') ? SKIN.rot : W.skin
  const slim = W.slim || 1, kA = snap(clamp((.85 + .08 * s.arms + .02 * s.back) * g * slim * (o.flex && o.tough ? 1.35 : 1), .6, 2)), kT = snap(Math.min(1.8, (.9 + .07 * s.back + .03 * s.arms) * g * slim)), kL = snap(Math.min(1.8, .88 + .08 * s.legs) * (slim + 1) / 2), kF = snap(.85 + .25 * kA)
  const [iron, ik] = !o.flex && !mad('kran') && (mad('ego') ? ['lang', 1.7] : BAR[s.bar]) || [], both = iron === 'lang'
  const face = o.face ?? .9, legs = o.legs ?? face, body = o.body ?? face, aim = o.aim ?? face
  const ride = o.ride, amp = ride ? 0 : o.amp || 0, ph = o.gait || 0, sn = sin(ph), cs = cos(ph), u = o.hit ?? 9, hit = punch(u), ku = o.kick || 0, kick = ku > 0 ? sin(ku * PI) ** .6 : 0, guard = (o.guard || 0) * (1 - amp * .35), air = sin((o.t || 0) * 2.6), still = 1 - amp
  const mine = iron ? -1 : o.side ? 1 : -1 // Arm, der schlägt: -1 rechts, 1 links
  // Winkel der Gelenke. Das Knie beugt sich, während das Bein nach vorn schwingt, und ist beim Auftreten fast gestreckt
  const stride = (q, w, lead) => ({ a: amp * (-.78 * q - .12) + still * hit * (lead ? -.3 : .22) + still * guard * (lead ? -.14 : .1), b: amp * (.2 + 1.25 * Math.max(0, w) ** 1.3 + .25 * Math.max(0, -q)) + still * (hit * .25 + guard * .14), f: amp * (-.25 * Math.max(0, q) + .55 * Math.max(0, -q)), dir: legs })
  const R = stride(-sn, -cs, false), L = stride(sn, cs, true)
  if (kick) { R.a = R.a * (1 - kick) - 1.6 * kick; R.b = 1.7 * Math.max(0, 1 - ku * 3) * kick; R.f = -.2 * kick; R.dir = o.kickA; L.b += .25 * kick }
  const su = o.slide, slide = su >= 0 ? sin(clamp(su, 0, 1) * PI) ** .4 : 0 // Grätsche: Holzfuß voraus, das andere Bein angewinkelt
  if (slide) { Object.assign(R, { a: mix(R.a, -1.5, slide), b: mix(R.b, .02, slide), f: 0, dir: o.slideA }); Object.assign(L, { a: mix(L.a, -.5, slide), b: mix(L.b, 2, slide), f: 0, dir: o.slideA }) }
  // Im Sattel: Füße in den Steigbügeln oder auf den Pedalen, das Knie ergibt sich daraus
  const steer = (d, y) => { const D = Math.min(109, Math.hypot(d, y)), t = Math.atan2(d, y), k = (a, b, c) => Math.acos(clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1)); return { a: -(t + k(48, D, 62)), b: PI - k(48, 62, D), f: .1, dir: legs } }
  const mount = ride && (ride === 'rad' ? bike(legs, ph) : horse(legs, ph, o.amp || 0, o.buck || 0, o.t || 0))
  if (ride === 'rad') { const t = ph * .7; Object.assign(R, steer(-6 + sin(t) * 15, 74 - cos(t) * 15)); Object.assign(L, steer(-6 - sin(t) * 15, 74 + cos(t) * 15)) } else if (ride) { Object.assign(R, steer(10, 84)); Object.assign(L, steer(10, 84)) }
  const low = l => 48 * cos(l.a) + 62 * cos(l.a + l.b), sole = Math.max(low(L), kick ? 0 : low(R)), hop = amp * 7 * Math.max(0, cos(2 * ph)) // kurze Flugphase
  c.save(); c.scale(K, K); shade(c, ride ? 62 + 62 * Math.abs(cos(legs)) : 46 * kT + 24 - hop); if (o.dead) c.rotate(.5)
  const res = resOf(c), wide = k => (x, y) => [x * k, y], push = hit * (both ? 5 : 11) * still
  // Ein Glied zwischen zwei Gelenken: aus der Richtung im Raum wird Drehung und Länge im Bild
  const bone = (x, y, z, len, dx, dy, dz) => ({ x, y, z: z + dz / 2, r: Math.atan2(-dx, dy), st: Math.max(.3, Math.hypot(dx, dy) / len), ex: x + dx, ey: y + dy, ez: z + dz })
  const swing = (len, ang, dir, tip) => { const d = -sin(ang) * len; return [d * cos(dir), cos(ang) * len + d * sin(dir) * tip, d * sin(dir)] }
  const show = (b, m, k, key, list, warp) => at(c, b.x, b.y, b.r, () => { c.scale(m * k, b.st * k); put(c, res, key, list, { warp }) })
  const offX = ride ? 0 : push * cos(aim), offY = ride ? mount.seat + 110 : 110 - sole - hop + push * .5 * sin(aim)
  c.translate(offX, offY)
  const hip = ride ? legs : view(legs), hx = ride === 'pferd' ? 36 : ride ? 14 : 23 * (.5 + .5 * kL)
  const leg = (l, q) => {
    const up = bone(px(hip, 0, l * hx), -110 + pz(hip, 0, l * hx) * .12, pz(hip, 0, l * hx), 48, ...swing(48, q.a, q.dir, .3)), lo = bone(up.ex, up.ey, up.ez, 42, ...swing(42, q.a + q.b, q.dir, .3)), m = cos(q.dir) < 0 ? -1 : 1, toe = Math.round(q.dir / (PI / 8))
    return { z: lo.z + up.z, f: () => {
      if (W.peg && l < 0) show(lo, m, 1, 'holzfuss', W.peg)
      else {
        at(c, lo.ex, lo.ey, lo.r * .7 + q.f * cos(q.dir), () => { c.scale(m, 1); c.translate(2, -42); put(c, res, W.key + 'schuh' + (toe + 16) % 16, W.shoe(toe * PI / 8)) })
        show(lo, m, 1, tone + 'wade' + kL, W.shin(skin), (x, y) => [x * (y < 38 ? kL : mix(kL, 1, .7)), y])
      }
      show(up, m, 1, W.key + 'hose' + kL, W.thigh, wide(kL))
    } }
  }
  const carry = mount ? mount.parts.map(q => ({ z: q.z, f: () => at(c, -offX, -offY, 0, () => q.f(c)) })) : [], legParts = [leg(-1, R), leg(1, L)]; if (mount) for (const q of legParts) q.z = q.z / 2 + (q.z > 0 ? 24 : -24)
  for (const q of [...legParts, ...carry.filter(q => q.z < 46)].sort((a, b) => a.z - b.z)) q.f()
  c.save()
  // Oberkörper lehnt sich in die Laufrichtung und in den Schlag und dreht die schlagende Schulter nach vorn
  c.translate(0, -106); c.rotate((ride === 'rad' ? .32 : ride ? .1 : 0) * cos(legs) + amp * .15 * cos(legs) + hit * (both ? .2 : .13) * cos(aim) - kick * .28 * cos(o.kickA || 0) - slide * .8 * cos(o.slideA || 0)); c.translate(0, 106 + still * air * .8 + amp * .1 * 40 * Math.max(0, sin(legs)))
  const chest = view(body) + amp * sn * .22 + mine * hit * (iron ? .2 : .5) * (both ? 0 : 1), step = PI / 16, cf = Math.round(chest / step), hf = Math.round(view(face) / step), look = Math.round(sin(face) * 3) / 3
  const A = ARM(kA, skin), fast = u >= 1 ? 1 : 1 - (1 - clamp(u / .3, 0, 1)) ** 3, leave = smooth(clamp((u - .4) / .6, 0, 1)) // Eisen: großer Bogen, dann zurück
  const sx = 42 * kT + 9 * kA
  const arm = l => { // l: -1 rechter Arm, 1 linker Arm
    const on = both || l === mine, h = on ? hit : 0, q = l > 0 ? -sn : sn // Arme schwingen gegen die Beine
    let a = mix(both ? -.3 : -.06 + air * .025, both ? -.35 + q * .12 : -q * .85 + .1, amp), b = mix(both ? -1 : -.22, both ? -1.05 : -1.35 - q * .4, amp), dir = body, st = 1, out = .1
    if (!both) { const gk = guard * (iron && l < 0 ? .55 : 1); a = mix(a, -.5 + air * .03, gk); b = mix(b, -1.95, gk) }
    if (ride) { a = ride === 'rad' ? -.02 : -.45; b = ride === 'rad' ? -1.15 : -.95 } // Lenker oder Zügel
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
      f: () => { show(lo, m, 1, tone + 'unterarm' + kA, A.fore, wide(kA)); show(up, m, 1, tone + 'oberarm' + kA, A.up, wide(kA)); if (W.cuff) show(up, m, 1, W.key + 'aermel' + kA, W.cuff, (X, Y) => [X * kA * 1.08, Y]) }, fist: () => show(hand, m, kf, tone + 'faust' + kF, A.fist, (x, y) => [x * kF, y * kF]) }
  }
  const r = arm(-1), l = arm(1), list = [{ z: 0, f: () => {
    const loose = () => at(c, cos(face) * 3, -206, amp * sn * .05 - amp * .12 * cos(legs), () => { c.translate(0, 206 + look * 2); put(c, res, W.key + 'lang' + hf, W.mane(hf * step)) }), away = sin(hf * step) < 0
    if (W.mane && !away) loose()
    put(c, res, tone + 'rumpf' + kT + '_' + cf, W.torso(skin, cf * step, kT))
    at(c, 0, -206, -amp * .1 * cos(legs) + amp * cs * .03, () => { c.translate(cos(face) * (3 + hit * 4), 206 + amp * sin(2 * ph) * 2 + look * 2); put(c, res, tone + 'kopf' + (o.rage ? 'w' : mad('stack') ? 'v' : '') + hf + '_' + look.toFixed(1), W.head(skin, hf * step, look, o.rage ? 'wut' : mad('stack'))) })
    if (W.mane && away) loose()
  } }]
  if (both) { // Die Stange liegt quer vor dem Körper in beiden Händen
    const [x, y] = r.grip, [v, w] = l.grip, bx = sin(chest), by = -cos(chest) * .4, len = Math.max(.3, Math.hypot(bx, by))
    list.push({ z: r.z + l.z, f: () => { r.f(); l.f(); at(c, (x + v) / 2, (y + w) / 2, Math.atan2(by, bx), () => { c.scale(ik * len, ik); put(c, res * ik, iron, IRON[iron]) }); r.fist(); l.fist() } })
  } else for (const q of [r, l]) list.push({ z: q.z, f: () => { q.f(); if (iron && q === r) at(c, ...q.grip, q.hand.r, () => { c.scale(ik, ik); put(c, res * ik, iron, IRON[iron]) }); q.fist() } })
  for (const q of list.sort((a, b) => a.z - b.z)) q.f()
  c.restore()
  for (const q of carry.filter(q => q.z >= 46).sort((a, b) => a.z - b.z)) q.f()
  if (o.tough) for (let i = 0; i < 3; i++) { // Kajos Schutz: Sterne kreisen, kurz vor Schluss flackern sie
    if (o.tough < 2 && sin(o.t * 22) > 0) break
    const w = o.t * 3.2 + i * TAU / 3, x = cos(w) * 92, y = -130 + sin(w) * 26; c.globalAlpha = sin(w) < 0 ? .45 : 1; c.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? 8 : 18, v = j * PI / 5 - PI / 2 + w * .5; c.lineTo(x + cos(v) * q, y + sin(v) * q) } c.closePath(); c.fillStyle = '#ffcc2b'; c.fill(); c.lineWidth = LINE; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.globalAlpha = 1
  }
  c.restore()
}

// ---------- Reittiere: aus dicken Strichen im Raum, deshalb aus jeder Richtung richtig ----------
// Ein Punkt ist [nach vorn, zur Seite, Höhe]. tube zeichnet ihn als Rohr mit Umriss, Schatten und Glanz
const tubes = (at3, out) => (pts, w, col, o = {}) => {
  const P = pts.map(at3), z = (o.z ?? P.reduce((s, p) => s + p[2], 0) / P.length)
  out.push({ z, f: c => { c.lineCap = c.lineJoin = 'round'; const go = (k, color, dy = 0) => { c.lineWidth = k; c.strokeStyle = color; c.beginPath(); for (const p of P) c.lineTo(p[0], p[1] + dy); if (P.length > 1 && P.every(p => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) < 1)) c.lineTo(P[0][0] + .1, P[0][1]); c.stroke() }
    go(w + LINE * 2, INK); go(w, col); if (o.dark) go(w * .5, o.dark, w * .22); if (o.shine) go(w * .16, o.shine, -w * .28) } })
}
function horse(f, ph, amp, buck, t) {
  const B = 1.5, out = [], kick = buck ? sin(clamp(buck, 0, 1) * PI) ** .7 : 0, g = ph * .8, hop = amp * 9 * Math.abs(sin(g)) + (1 - amp) * sin(t * 2.5) * 1.2, pitch = kick * .5 - amp * .07 * sin(2 * g)
  // pitch hebt das Hinterteil, gedreht wird um die Vorderbeine
  const at3 = ([d, l, y]) => { const a = d - 40, D = 40 + a * cos(pitch) + y * sin(pitch), Y = y * cos(pitch) + a * sin(pitch) - hop; return [px(f, D, l) * B, (Y + pz(f, D, l) * .3) * B, pz(f, D, l) * B] }
  const tube = tubes(at3, out), C = '#9a5a30', D = '#6b3a1c', H = '#c88752', K2 = '#2b1a12', W = B
  const limb = (d, l, phase, hind) => { const s = sin(g * 2 + phase), a = (hind && kick ? 0 : amp * .75 * s) + (hind ? kick * 1.9 : 0), b = hind ? (kick ? -.25 * kick : amp * .5 * Math.max(0, -cos(g * 2 + phase))) : amp * 1.1 * Math.max(0, -cos(g * 2 + phase)), k = [d - sin(a) * 40, l, -80 + cos(a) * 40], e = [k[0] - sin(a + b) * 34, l, k[2] + cos(a + b) * 34]
    tube([[d, l * .8, -86], k], 19 * W, C, { dark: D }); tube([k, e], 12 * W, C, { dark: D }); tube([[e[0], l, e[2]], [e[0] + 4, l, e[2] + 5]], 14 * W, K2) }
  limb(42, -18, 0); limb(42, 18, .9); limb(-46, -19, 2.6, true); limb(-46, 19, 3.5, true)
  const wag = sin(t * 5 + ph) * 8; tube([[-66, 0, -116], [-88, wag * .4, -112], [-102, wag, -84], [-104, wag * 1.6, -52]], 15 * W, K2, { shine: '#6b4630' })
  tube([[-44, 0, -102], [-10, 0, -98], [44, 0, -102]], 62 * W, C, { dark: D, shine: H, z: 0 })
  tube([[-26, 0, -128], [14, 0, -128]], 17 * W, '#e3262e', { dark: '#a5141c', z: 6 }) // Satteldecke
  const nod = amp * sin(2 * g) * 5; tube([[48, 0, -112], [68, 0, -140 + nod * .4], [79, 0, -166 + nod]], 35 * W, C, { dark: D, shine: H })
  for (let i = 0; i < 5; i++) { const u = i / 4, d = 42 + u * 30, y = -130 - u * 48 + nod * u; tube([[d, 0, y], [d - 12 - amp * 6, (i % 2 ? 6 : -6), y + 10 + sin(t * 7 + i) * 2]], 13 * W, K2, { z: pz(f, d, 0) * B + (sin(f) < 0 ? 9 : -9) }) }
  tube([[80, 0, -172 + nod], [112, 0, -149 + nod]], 30 * W, C, { dark: D, shine: H }); tube([[108, 0, -152 + nod], [116, 0, -147 + nod]], 22 * W, '#d9a97c', { dark: '#a9744a' })
  const zh = pz(f, 96, 0) * B
  for (const l of [-9, 9]) tube([[74, l, -184 + nod], [71, l * 1.25, -200 + nod]], 8 * W, C, { z: zh + 3 })
  out.push({ z: zh + 8, f: c => { const q = (d, l, y) => at3([d, l, y + nod]); c.lineCap = 'round'; c.strokeStyle = '#e3262e'; c.lineWidth = 5; c.beginPath(); { const [a, b] = [q(104, 0, -168), q(99, 0, -142)]; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]) } c.stroke()
    if (sin(f) > -.35) for (const l of [-12, 12]) { const e = q(90, l, -174); if (e[2] < q(90, 0, -174)[2] - 9) continue; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(e[0], e[1], 6.5, 7.5, 0, 0, TAU); c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(e[0] + cos(f) * 2, e[1] + 1, 3.6, 0, TAU); c.fill() } // Auge
    if (sin(f) > -.35) for (const l of [-5, 5]) { const n = q(120, l, -149); c.fillStyle = '#5b3219'; c.beginPath(); c.ellipse(n[0], n[1], 2.4, 3, 0, 0, TAU); c.fill() } } })
  tube([[104, 0, -150 + nod], [66, 12, -146], [34, 10, -172]], 3, '#7a1a1f', { z: 30 }) // Zügel
  return { parts: out, seat: at3([-6, 0, -134])[1] }
}
function bike(f, ph) {
  const out = [], at3 = ([d, l, y]) => [px(f, d, l), y + pz(f, d, l) * .3, pz(f, d, l)], tube = tubes(at3, out), RED = '#1fa37a', DARKR = '#12705a', spin = ph * 1.5, bob = sin(ph * 1.4) * .8
  for (const d of [-60, 60]) { const [x, y, z] = at3([d, 0, -42]), rx = Math.max(5, 40 * Math.abs(cos(f)))
    out.push({ z, f: c => { c.beginPath(); c.ellipse(x, y, rx, 40, 0, 0, TAU); c.fillStyle = 'rgba(220,230,240,.25)'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#8a909c'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = spin + i * PI / 4; c.moveTo(x, y); c.lineTo(x + cos(a) * rx, y + sin(a) * 40) } c.stroke()
      for (const [w, col] of [[14, INK], [7, '#33363d'], [2, '#8a909c']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.ellipse(x, y, rx, 40, 0, 0, TAU); c.stroke() } c.fillStyle = '#ffcc2b'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill() } }) }
  const hub = [-6, 0, -38], seat = [-22, 0, -94 + bob], top = [42, 0, -94 + bob]
  tube([[-60, 0, -42], hub], 6, RED); tube([[-60, 0, -42], seat], 6, RED); tube([hub, seat], 9, RED, { shine: '#8ff0cf' }); tube([seat, top], 9, RED, { dark: DARKR, shine: '#8ff0cf', z: 1 }); tube([hub, [44, 0, -84 + bob]], 10, RED, { dark: DARKR, shine: '#8ff0cf', z: 1 }); tube([[40, 0, -106 + bob], [60, 0, -42]], 7, '#c9ccd4')
  tube([[-34, 0, -106 + bob], [-10, 0, -106 + bob]], 11, '#23262d', { z: 2 }); tube([[40, 0, -110 + bob], [56, 0, -116 + bob]], 7, '#c9ccd4'); tube([[56, -30, -118 + bob], [56, 30, -118 + bob]], 8, '#23262d', { z: pz(f, 56, 0) + 2 }); tube([[62, 0, -108 + bob], [64, 0, -108 + bob]], 12, '#fff2b8', { z: pz(f, 58, 0) + 4 })
  const t = ph * .7; for (const l of [-1, 1]) tube([[-6, l * 8, -38], [-6 - l * sin(t) * 15, l * 12, -38 + l * cos(t) * 15]], 5, '#8a909c')
  return { parts: out, seat: at3([-20, 0, -112 + bob])[1] - 2 }
}

// ---------- Zombies ----------
// Gleiches Gelenk-Gerüst wie KNAX. Jede Art beschreibt nur ihr Aussehen und ihre Haltung, siehe KIND.
const Z = SKIN.zombie, GREY = ['#a9b892', '#74855f', '#cdd8b8'], SICK = ['#aecb62', '#748f33', '#d6e88f'], DARK = '#3a2a1e', BLOOD = '#a5141c'
const PARTY = [['#ffcc2b', '#d99a10'], ['#d9527e', '#a02f57'], ['#2f6fde', '#1d489c']]
// Kleidung am Bein: [Oberschenkel, Unterschenkel]. Knie und Knöchel liegen wie bei KNAX
const TROUSER = (col, dark, line, o = {}) => [[part('M-20,-12 C-24,8 -24,30 -21,46 C-12,56 12,56 19,46 C22,30 23,6 19,-12Z', col, [fl('M-32,-16 L-10,-16 C-14,14 -14,40 -12,60 L-32,60Z', dark), ...(o.rip ? [part('M-10,22 L9,19 L12,33 L5,39 L-8,35Z', Z[1], [ln('M-8,27 L9,25 M-7,32 L8,31', 1.8, '#d8e0ee')], 2.4)] : []), ...(o.stripe ? [fl('M12,-16 L18,-16 L21,60 L14,60Z', o.stripe)] : []), ln('M2,4 C6,8 10,10 15,10', 2, line)])],
  [part(o.neat ? 'M-19,-4 L17,-4 C19,14 17,30 16,45 L-19,45 C-22,28 -23,12 -19,-4Z' : 'M-19,-4 L17,-4 C19,14 16,30 14,42 L8,48 L2,41 L-5,49 L-11,41 L-20,46 C-22,28 -23,12 -19,-4Z', col, [fl('M-32,-8 L-10,-8 C-13,14 -13,34 -11,54 L-32,54Z', dark), ...(o.stripe ? [fl('M11,-8 L17,-8 L17,54 L10,54Z', o.stripe)] : []), ln('M-14,20 C-8,24 0,24 8,20 M-12,33 C-6,36 0,36 6,33', 2, line)])]]
const BARE = ([a, b, h], sock) => [part('M-16,-8 C-25,12 -20,30 -13,44 L10,44 C13,28 16,12 14,-8Z', a, [fl('M-28,-10 L-10,-10 C-16,12 -10,28 -6,46 L-26,46Z', b), fl('M5,2 C11,10 9,20 5,28 C3,20 2,10 5,2Z', h), ...(sock ? [fl('M-26,14 L22,14 L20,46 L-26,46Z', '#fff'), fl('M-26,18 L20,18 L20,22 L-26,22Z', sock)] : []), ...(a === Z[0] ? [ln('M-10,6 L-2,10 M-6,4 L-7,12', 2, BLOOD)] : [])])]
const SHORTS = (col, dark, edge) => [part('M-20,-16 C-25,8 -28,26 -27,38 L22,40 C23,24 23,6 20,-16Z', col, [fl('M-32,-18 L-12,-18 C-16,8 -16,30 -15,52 L-32,52Z', dark), ln('M-28,34 L26,36', 3, edge)])]
const ARMS = skin => { const A = ARM(1, skin); return { up: A.up, fore: [A.fore[0], ln('M-6,18 L8,22 M-2,15 L-4,25 M4,17 L2,27', 2, '#3c1a14')], fist: A.fist } }
const CUFF = (a, b, torn) => [part(torn ? 'M-25,-14 C-31,8 -30,24 -27,38 L-17,32 L-8,41 L2,33 L12,40 L23,32 C27,18 27,2 24,-12 C10,-24 -12,-24 -25,-14Z' : 'M-25,-14 C-31,8 -31,26 -29,38 L25,38 C28,20 27,2 24,-12 C10,-24 -12,-24 -25,-14Z', a, [fl('M-36,-26 L-12,-26 C-18,4 -17,24 -14,46 L-36,46Z', b), ln('M18,12 C14,16 8,17 4,16', 2, b)])]
// Klauenhand, 0,0 ist das Handgelenk: krumme Finger mit Nägeln
const CLAW = ['M-8,8 C-14,20 -15,29 -9,37', 'M-2,12 C-4,26 -3,35 2,42', 'M5,12 C8,24 9,33 11,40', 'M10,8 C18,17 20,26 19,32', 'M-8,5 C-17,7 -22,14 -20,22']
const HAND = ([a, b]) => [q => { fingers(CLAW, 7.5, a)(q); const p = ell(1, 6, 12, 12); q.rec(p); q.c.fillStyle = q.white ? '#fff' : a; q.c.fill(new Path2D(p)) }, fl('M-11,2 C-13,12 -9,18 -4,18 C-7,12 -7,4 -6,-4Z', b), ln('M-1,18 L-2,12 M6,18 L5,12', 2, b), fl([[-9, 37], [2, 42], [11, 40], [19, 32], [-20, 22]].map(([x, y]) => ell(x, y, 3, 3.5)).join(' '), '#3f3320')]
const FOOT = ([a, b]) => f => { const e = Math.abs(cos(f)), t = 14 + 15 * e, k = sin(f) < -.5; return [part(`M-12,38 L9,38 C${10 + 3 * e},48 ${t - 2},51 ${t},60 C${t + 2},65 ${t},68 ${t - 3},68 L-17,68 C-19,56 -16,46 -12,38Z`, a, [fl('M-24,34 L-7,34 C-11,48 -11,58 -9,72 L-24,72Z', b), ...(k ? [] : [ln([0, 1, 2].map(i => `M${t - 7 - i * 7},${61 - i * .5} L${t - 7 - i * 7},69`).join(' '), 2)]), fl('M-10,42 L5,40 L6,46 L-10,49Z', BLOOD)])] }

// Rumpf: o.col Stoff, o.tank ohne Ärmel, o.torn zerfetzter Saum, o.on(Werkzeuge) Aufdruck und Flecken
function zbody(f, kT, o) {
  const s = sin(f), k = Math.sqrt(s * s + .6 * cos(f) ** 2), waist = o.belly || 1, wide = (x, y) => [x * mix((1 + (kT - 1) * .3) * waist, kT, clamp((-y - 105) / 75, 0, 1)), y]
  const out = d => xy(d, (x, y) => [wide(x, y)[0] * k, y]), on = (d, back) => xy(d, (x, y) => { const u = wide(x, y)[0], R = wide(y < -150 ? 53 : 42, y)[0]; return [(back ? -1 : 1) * turned(back ? -f : f, R, .74)(u), y] })
  const word = (t, y, size, col, back) => (back ? -s : s) < .2 ? [] : [g => { const c = g.c; c.save(); c.translate(px(f, (back ? -34 : 30) * kT, 0), 0); c.scale(Math.abs(s), 1); text(t, 0, y, size, col, -.06)(g); c.restore() }]
  const mid = cos(f) * 7, hem = o.hem || -98, tail = o.torn ? `L34,${hem + 2} L27,${hem - 9} L17,${hem + 4} L7,${hem - 7} L-4,${hem + 5} L-14,${hem - 8} L-26,${hem + 3} L-40,${hem - 8}` : `C14,${hem + 7} -14,${hem + 7} -40,${hem}`
  const shirt = o.tank ? `M-34,-213 C-30,-200 -16,-182 0,-182 C16,-182 30,-200 34,-213 L44,-208 C38,-188 44,-172 50,-166 C48,-144 41,-128 40,${hem} ${tail} C-41,-128 -48,-144 -50,-166 C-44,-172 -38,-188 -44,-208Z` : `M-26,-212 C-20,-200 -10,-182 0,-182 C10,-182 20,-200 26,-212 C40,-212 50,-206 53,-198 C58,-178 46,-146 40,${hem} ${tail} C-46,-146 -58,-178 -53,-198 C-50,-206 -40,-212 -26,-212Z`
  const neck = s > -.15 ? (o.tank ? -182 : -194) : -199
  return [part(out('M-48,-206 C-30,-220 30,-220 48,-206 C58,-184 46,-146 38,-106 L-38,-106 C-46,-146 -58,-184 -48,-206Z'), o.skin[0], [fl(out('M-62,-216 L-34,-216 C-44,-180 -34,-140 -26,-104 L-62,-104Z'), o.skin[1]), ...(s > .2 ? [ln(on('M-26,-204 C-18,-198 -10,-197 -6,-199 M24,-204 C16,-198 8,-197 4,-199'), 2.2, o.skin[1])] : [])]),
    part(xy(out(shirt), (x, y) => y === -182 ? [x + mid, neck] : [x, y]), o.col, [fl(out('M-66,-220 L-36,-220 C-38,-180 -34,-140 -24,-82 L-66,-82Z'), o.dark), ...(o.on ? o.on({ s, out, on, word, see: s > .05 }) : [])])]
}
const GORE = ({ on, see }) => see ? [fl(on('M18,-134 C30,-140 40,-130 36,-118 C40,-108 30,-104 26,-112 C16,-112 12,-126 18,-134Z'), BLOOD), fl(on('M-14,-192 C-8,-196 0,-190 -4,-184 C-2,-176 -8,-174 -9,-182 C-16,-184 -18,-188 -14,-192Z'), BLOOD)] : [fl(on('M-22,-160 C-10,-168 0,-156 -6,-144 C-14,-136 -28,-146 -22,-160Z', true), BLOOD)]
const TEAR = ({ on, see }) => see ? [part(on('M-20,-130 L2,-134 L-2,-122 L4,-114 L-16,-112 L-12,-120Z'), Z[1], [ln(on('M-14,-126 C-8,-128 -4,-128 0,-128 M-12,-118 C-6,-120 -2,-120 2,-118'), 2.4, '#d9e3b8')], 2.4)] : []
const MUSCLE = (w, col) => t => [t.see ? ln(t.on('M0,-180 L0,-156 M-38,-164 C-26,-152 -10,-152 0,-158 C10,-152 26,-152 38,-164'), w, col) : ln(t.out('M-30,-184 C-18,-168 -16,-150 -20,-134 M30,-184 C18,-168 16,-150 20,-134 M0,-170 L0,-112'), w, col)]

// Haare als Ring um den Kopf: [Winkel ab Gesicht, Abstand, Höhe, Breite, Länge]. free lässt das Gesicht frei
const ring = (R, y, rx, ry, n, free = 0, turn = 0) => Array.from({ length: n }, (_, i) => [(i + turn) / n * TAU - PI, R, y, rx, ry]).filter(q => Math.abs(q[0]) >= free / 180 * PI)
function hair3(f, list, col, line, shine) { // mit shine lockig, ohne glatt
  const all = list.map(([w, R, y, a, b]) => ({ x: px(f, R * cos(w), R * sin(w)), y, a, b, z: pz(f, R * cos(w), R * sin(w)) })).sort((u, v) => u.z - v.z)
  const lock = u => { const p = (a, b) => (u.x + a * u.a).toFixed(1) + ',' + (u.y + b * u.b).toFixed(1); return `M${p(-.3, -.6)} C${p(.1, 0)} ${p(-.3, .4)} ${p(.1, .8)}` }
  const draw = l => l.length ? [blobs(l.map(u => ell(u.x, u.y, u.a, u.b)), col), ln(l.map(u => shine ? wave([u.x, u.y, u.a]) : lock(u)).join(' '), 2.1, line), ...(shine ? [ln(l.filter(u => u.a > 12).map(u => gloss([u.x, u.y, u.a])).join(' ') || 'M0,-300', 2.6, shine)] : [])] : []
  return { back: draw(all.filter(u => u.z < 0)), front: draw(all.filter(u => u.z >= 0)) }
}
// Kopf: o.hair, o.face(Werkzeuge), o.ears an den Ohren, o.scalp Kopfhaut, o.top obendrauf
function zhead(f, o) {
  const q = cos(f), s = sin(f), skin = o.skin, on = turned(f, 36, .8), m = d => xy(d, (x, y) => [on(x - 13), y + (o.look || 0) * 4]), jaw = d => xy(d, (x, y) => [x + q * 9 * clamp((y + 262) / 30, 0, 1), y]), see = s > .02, h = o.hair ? o.hair(f) : { back: [], front: [] }
  const eye = (l, r, big = 1) => { const z = pz(f, 32, l) / 34; if (z < .1) return []; const n = clamp(z * 1.15, .35, 1), x = on(l); return [fl(ell(x, -258, (r + 3) * n, r + 2), o.lid || '#4f6b31'), part(ell(x, -259, r * n, r), '#fdf6c9', [fl(ell(x + q * 3 * n, -258, 3.4 * n * big, 3.6 * big), '#c0141c'), ln(`M${(x - r * n).toFixed(1)},-264 L${(x - r * .5 * n).toFixed(1)},-261`, 1.3, '#c0141c')], 3)] }
  const T = { f, q, s, on, m, see, eye, look: o.look || 0 }
  const ear = l => { const z = pz(f, -4, l), x = px(f, -4, l); return z < -12 ? [] : [part(ell(x, -251, 7 + 2 * Math.abs(s), 11), skin[0], [fl(ell(x + 1, -250, 3.5, 6.5), skin[1])], 3.5), ...(o.ears ? o.ears(x, T) : [])] }
  return [...h.back, part(xy('M-16,-228 L16,-228 L20,-202 C10,-193 -10,-193 -20,-202Z', (x, y) => [x - q * 3, y]), skin[0], [fl('M-30,-238 L32,-238 L26,-216 C10,-208 -8,-208 -24,-198Z', skin[1])]),
    part(jaw(o.human ? 'M-35,-282 C-38,-250 -27,-226 0,-218 C27,-226 38,-250 35,-282 C32,-306 -32,-306 -35,-282Z' : 'M-36,-280 C-40,-246 -30,-232 -18,-224 C-12,-208 12,-208 18,-224 C30,-232 40,-246 36,-280 C32,-306 -32,-306 -36,-280Z'), skin[0], [fl(jaw('M-46,-304 L-20,-304 C-27,-256 -18,-236 -4,-228 L-4,-204 L-46,-204Z'), skin[1]), fl(ell(px(f, 12, 16), -290, 9, 6), skin[2]), ...(o.scalp ? o.scalp(T) : []), ...(see ? o.face(T) : [])]),
    ...ear(-35), ...ear(35), ...h.front, ...(o.top ? o.top(T) : [])]
}
const BROWS = (T, col = '#3f5724') => [ln(T.m('M-12,-272 C-4,-277 6,-274 9,-268'), 4.5, col), ln(T.m('M18,-268 C23,-273 31,-274 38,-271'), 4.5, col)]
const NOSE = T => [fl(T.m('M13,-252 L9,-244 L14,-246 L19,-244 L17,-252Z'), INK)]
const MAW = T => [part(T.m('M-8,-238 C4,-242 22,-242 34,-238 C34,-224 24,-214 13,-214 C2,-214 -8,-224 -8,-238Z'), '#3c0a0e', [fl(T.m('M-6,-241 L2,-242 L0,-231Z M6,-243 L14,-243 L11,-233Z M22,-243 L31,-241 L26,-231Z M4,-212 L10,-212 L8,-222Z M17,-212 L25,-215 L21,-224Z'), '#f2e8b8'), fl(T.m('M5,-218 C9,-222 17,-222 22,-218 L20,-210 L6,-210Z'), '#b8404a')], 3.5)]
const BRAIN = T => { const x = px(T.f, 2, 17), s = d => xy(d, (a, b) => [a + x, b]); return [part(ell(x, -292, 15, 10), '#e58a96', [ln(s('M-11,-292 C-6,-298 -3,-290 2,-293 C6,-296 8,-290 13,-291 M-7,-286 C0,-285 3,-288 8,-286'), 2.2, '#a8404e')], 3.5)] }
const CONE = ([a, b]) => T => { const d = s => xy(s, (x, y) => [x + y / 52 * T.q * 9 - T.q * 5, y - 298]); return [part(d('M-21,5 C-8,11 8,11 21,5 L2,-52Z'), a, [fl(d('M-26,10 L2,-58 L-6,16Z'), b), ...[[3, -12, 4], [-6, -22, 3], [5, -30, 3.2], [-10, -1, 3.6], [13, 1, 3.4]].map(([x, y, r], i) => fl(d(ell(x, y, r, r)), ['#fff', '#1fa37a', '#e3262e'][i % 3]))]), fingers([0, 1, 2].map(i => { const x = cos(i * 1.05) * 9, y = sin(i * 1.05) * 9; return d(`M${2 - x},${-53 - y} L${2 + x},${-53 + y}`) }), 3.4, '#fff')] }
const TUFTS = f => hair3(f, [...ring(34, -276, 7, 11, 9, 70), ...ring(33, -262, 6, 10, 7, 115)], DARK, '#1b100a') // fast kahl

// ---------- Haltung ----------
// st: { walk, T Schritt, wind 0..1 ausholen, hit 0..1 zuschlagen }. a Schulter oder Hüfte, b Ellbogen oder Knie, out seitlich
const LEGS = (A, knee, drag = 1) => st => [-1, 1].map(l => { const q = l * sin(st.T), w = l * cos(st.T), k = l < 0 ? drag : 1; return st.walk ? { a: -A * q - A * .12, b: .14 + knee * k * Math.max(0, w) ** 1.2 + .2 * Math.max(0, -q), f: A * (-.3 * Math.max(0, q) + .6 * Math.max(0, -q)) } : { a: l * -.12 - l * st.hit * .2, b: .12 + st.hit * .2, f: 0 } })
const reach = (base, hang) => (st, l) => { const bob = st.walk ? .15 * sin(2 * st.T + (l > 0 ? 1.8 : 0)) : 0; if (hang && l < 0 && !st.wind && !st.hit) return { a: st.walk ? .1 - .4 * sin(st.T) : .05, b: -.2, out: .12 }; return { a: st.hit ? mix(base, -.75, st.hit) : mix(base + bob, -2.55, st.wind), b: -.16 + bob * .8 - st.wind * .3, h: st.hit * .5 - .2 + bob } }

// Zeichnet eine Figur aus ihrer Beschreibung S in Haltung st und Richtung f
function doll(c, S, st, f, o = {}) {
  c.scale(S.K, S.K); shade(c, S.shadow || 58)
  const res = resOf(c), v = view(f), step = PI / 16, q = Math.round(v / step), vf = q * step, legs = S.legs(st), skin = S.skin, white = o.white, side = cos(f) < -.01 ? -1 : 1
  const show = (b, m, key, list, warp) => at(c, b.x, b.y, b.r, () => { c.scale(m, b.st); put(c, res, S.key + key, list, { warp, white }) })
  const bone = (x, y, z, len, [dx, dy, dz]) => ({ x, y, z: z + dz / 2, r: Math.atan2(-dx, dy), st: Math.max(.3, Math.hypot(dx, dy) / len), ex: x + dx, ey: y + dy, ez: z + dz })
  const swing = (len, a, tip, out = 0) => { const d = -sin(a) * len; return [d * cos(f) + px(v, 0, out * len), cos(a) * len + d * sin(f) * tip + pz(v, 0, out * len) * .1, d * sin(f) + pz(v, 0, out * len)] }
  const sole = Math.max(...legs.map(l => 48 * cos(l.a) + 62 * cos(l.a + l.b))), push = st.hit * 10 - st.wind * 6, kL = S.kL || 1, hx = S.hip || 21
  c.translate(push * cos(f), 110 - sole + push * .5 * sin(f))
  const leg = i => {
    const l = i ? 1 : -1, j = legs[i], z = pz(v, 0, l * hx), up = bone(px(v, 0, l * hx), -110 + z * .12, z, 48, swing(48, j.a, .3)), lo = bone(up.ex, up.ey, up.ez, 42, swing(42, j.a + j.b, .3)), toe = Math.round(f / (PI / 8)), w = (x, y) => [x * kL, y]
    return { z: lo.z + up.z, f: () => { at(c, lo.ex, lo.ey, lo.r * .7 + j.f * cos(f), () => { c.scale(side, 1); c.translate(2, -42); put(c, res, S.key + 'fuss' + i + '_' + (toe + 16) % 16, S.foot[i](toe * PI / 8), { white }) }); show(lo, side, 'schien' + i, S.shin[i], w); show(up, side, 'schenkel' + i, S.thigh[i], w) } }
  }
  for (const l of [leg(0), leg(1)].sort((a, b) => a.z - b.z)) l.f()
  const lean = (S.lean || .07) + (st.walk ? .05 * sin(2 * st.T) : 0) - st.wind * .28 + st.hit * .24 + (st.lean || 0)
  c.translate(0, -106); c.rotate(lean * cos(f)); c.translate(0, 106 + Math.max(-4, lean * 30 * sin(f)) + (st.air || 0))
  const sx = S.shoulder || 46, kA = S.kA || .68, hk = S.hand || .9
  const arm = l => {
    const p = S.arm(st, l), x = px(v, 0, l * sx), z = pz(v, 0, l * sx), y = -190 + z * .1, up = bone(x, y, z, 68, swing(68, p.a, .55, l * (p.out ?? .08))), lo = bone(up.ex, up.ey, up.ez, 42, swing(42, p.a + p.b, .55, l * (p.out2 || 0)))
    const m = Math.abs(lo.ex - lo.x) > 24 ? (lo.ex > lo.x ? 1 : -1) : x < 0 ? 1 : -1, w = (X, Y) => [X * kA, Y], fist = S.fist && S.fist(l), grip = [lo.ex - sin(lo.r) * 14 * hk, lo.ey + cos(lo.r) * 14 * hk]
    return { z: up.z + lo.z + 4, f: () => {
      if (S.noodle) { // Nudelarm: eine einzige weiche Schlangenlinie
        const P = [], len = Math.hypot(lo.ex - x, lo.ey - y), a = Math.atan2(lo.ey - y, lo.ex - x)
        for (let i = 0; i <= 16; i++) { const t = i / 16, k = sin(t * 9 + st.T * 2 + l) * 13 * Math.min(1, t * 2.5) * (1 - t * .4); P.push([x + cos(a) * len * t - sin(a) * k, y + sin(a) * len * t + cos(a) * k]) }
        for (const [w, col] of [[17, INK], [8.5, white ? '#fff' : skin[0]], ...(white ? [] : [[2.5, skin[2]]])]) { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const [X, Y] of P) c.lineTo(X, Y); c.stroke() }
      } else { show(lo, m, 'unterarm', S.A.fore, w); show(up, m, 'oberarm', S.A.up, w); if (S.cuff) show(up, m, 'aermel', S.cuff, (X, Y) => [X * kA * 1.08, Y]) }
      if (S.hold) S.hold(st, l, { c, f, r: lo.r, swing, hang: (turn, k, key, list) => at(c, grip[0], grip[1], turn, () => { c.scale(k, Math.abs(k)); put(c, res * Math.abs(k), key, list, { white }) }), grip, res, white })
      at(c, lo.ex, lo.ey, lo.r + (p.h || 0) * side, () => { c.scale(m * hk, hk); put(c, res, S.key + (fist ? 'faust' : 'hand'), fist ? S.A.fist : HAND(skin), { white }) })
    } }
  }
  const list = [arm(-1), arm(1), { z: 0, f: () => {
    const front = sin(vf) > -.1, over = () => put(c, res, S.key + 'bart' + q, S.over(vf), { white })
    if (S.over && !front) over()
    put(c, res, S.key + 'rumpf' + q, S.body(vf), { white, dir: o.dir })
    at(c, 0, -205, ((st.walk ? .1 * sin(st.T - .7) : 0) - lean * .5 + st.hit * .12) * side, () => { c.translate(cos(f) * (S.lean || 0) * 30, 205); put(c, res, S.key + 'kopf' + q, S.head(vf), { white }); if (S.over && front) over() })
  } }]
  for (const l of list.sort((a, b) => a.z - b.z)) l.f()
}

// ---------- Die Arten ----------
const two = v => [v, v], ZK = .254, SNEAK = (col, dark) => f => shoe(f, col, dark), GREEN = ARMS(Z)
const cloth = (...a) => { const [t, s] = TROUSER(...a); return { thigh: two(t), shin: two(s) } }
const kind = o => ({ skin: Z, K: ZK, A: GREEN, ...o })
const schlurf = (id, [col, dark, ink, l1, l2], hat, hang) => { const jeans = ['#54688c', '#37486a', '#263350'], P = TROUSER(...jeans); return kind({ key: 'schlurf' + id, text: true, thigh: [TROUSER(...jeans, { rip: true })[0], P[0]], shin: two(P[1]), foot: [FOOT(Z), SNEAK('#d8d4c6', '#a39e8b')], legs: LEGS(.5, .85, .45), arm: reach(-1.38, hang), cuff: CUFF(col, dark, true),
  body: f => zbody(f, .88, { skin: Z, col, dark, torn: true, on: t => [...t.word(l1, -164, 16, ink), ...t.word(l2, -146, 16, ink), ...GORE(t), ...TEAR(t)] }),
  head: f => zhead(f, { skin: Z, hair: TUFTS, face: T => [...T.eye(-13, 10.5), ...T.eye(14, 7.5, .8), ...BROWS(T), ...NOSE(T), ...MAW(T)], top: T => [...BRAIN(T), ...(hat >= 0 ? CONE(PARTY[hat])(T) : [])] }) }) }
const LENS = T => [...[-13, 14].flatMap(l => { const z = pz(T.f, 32, l); return z < 3 ? [] : [ln(ell(T.on(l), -258, 13 * clamp(z / 30, .4, 1), 12), 3.4)] }), ln(T.m('M8,-260 C11,-263 15,-263 18,-260'), 3)]
const box = d => q => q.rec(d) // Platz im Bild für Linien, die keine Fläche haben
const CANE = [box('M-10,-40 L34,120'), ln('M0,-14 L0,112', 14), ln('M0,-14 C0,-32 24,-32 24,-16', 14), ln('M0,-14 L0,112', 6.5, '#8a5527'), ln('M0,-14 C0,-32 24,-32 24,-16', 6.5, '#8a5527'), ln('M-1.5,-10 L-1.5,96', 1.8, '#c48a4e'), part('M-6,104 L6,104 L6,116 L-6,116Z', '#3b3f48', [], 3)]
const SHAKER = [part('M-13,-16 L13,-16 L10,26 L-10,26Z', '#d8e0e6', [fl('M-16,0 L16,0 L12,30 L-12,30Z', '#8a5a34'), fl('M-16,-18 L-6,-18 L-5,30 L-14,30Z', '#1b1412', .15), ln('M5,6 L10,6 M5,13 L9,13', 2, '#fff')]), part('M-15,-26 L15,-26 L15,-15 L-15,-15Z', '#e3262e', [fl('M-16,-28 L-6,-28 L-6,-14 L-16,-14Z', BLOOD)]), part('M-1,-34 L9,-34 L9,-26 L-1,-26Z', '#23262d', [], 3)]
const LIGHT = [box('M-46,-104 L46,14'), q => { if (q.white) return; const g = q.c.createRadialGradient(0, -58, 10, 0, -58, 44); g.addColorStop(0, 'rgba(255,248,201,.8)'); g.addColorStop(1, 'rgba(255,248,201,0)'); q.c.fillStyle = g; q.c.fill(new Path2D(ell(0, -58, 44, 44))) }, ln('M0,10 L0,-32', 11), ln('M0,10 L0,-32', 4, '#6b6f78'), ln(ell(0, -58, 24, 24), 17), ln(ell(0, -58, 24, 24), 9, '#fff8c9'), part('M-9,-74 L9,-74 L9,-42 L-9,-42Z', '#23262d', [fl('M-6,-71 L6,-71 L6,-46 L-6,-46Z', '#7fd0e8')], 3)]
const POD = (x, T) => [part(xy(`M-7,-253 C-7,-263 7,-263 7,-253 L${5 + T.q * 3},-230 C${5 + T.q * 3},-225 ${-2 + T.q * 3},-225 ${-2 + T.q * 3},-230 L-2,-245 C-6,-246 -7,-249 -7,-253Z`, (a, y) => [a + x, y]), '#fff', [fl(xy('M-8,-264 L-3,-264 L-3,-224 L-8,-224Z', (a, y) => [a + x, y]), '#cfd6e0')], 3)]
const KIND = {
  schlurf: [schlurf(0, ['#e6dfcd', '#b3a98f', '#2f6fde', 'NEUES JAHR', 'NEUES ICH'], 0, true), schlurf(1, ['#8fa3c7', '#61749a', '#fff6df', 'AB HEUTE', 'JEDEN TAG'], -1, false), schlurf(2, ['#b794c4', '#856393', '#fff6df', 'NUR MAL', 'GUCKEN'], 1, false)],
  // Brokkoli-Kopf: weißes Unterhemd, Nudelarme, AirPods
  cardio: [kind({ key: 'cardio', noodle: true, shoulder: 31, hip: 13, kL: .5, hand: .75, shadow: 44, lean: .2, windT: .28, thigh: two(SHORTS('#2b2b38', '#15151e', '#ff5aa5')), shin: two(BARE(Z, '#ff5aa5')), foot: two(SNEAK('#ff5aa5', '#b52f6d')), legs: LEGS(.85, 1.35),
    arm: (st, l) => ({ a: st.hit ? mix(-1.3, -.7, st.hit) : mix(-1.2 + (st.walk ? .45 * sin(st.T) * l : 0), -2.6, st.wind), b: -.3 + .3 * sin(st.T * 2 + l), out: .25, h: .3 * sin(st.T * 2) }),
    body: f => zbody(f, .6, { skin: Z, tank: true, col: '#f4f1e8', dark: '#c6c2b4', on: t => [ln([-32, -24, -16, -8, 0, 8, 16, 24, 32].map(x => t.on(`M${x},-206 L${x},-94`, !t.see)).join(' '), 1.6, '#cfcabb'), ...(t.see ? [fl(t.on('M10,-172 C20,-176 26,-164 18,-158 C22,-148 12,-146 10,-156 C2,-160 4,-170 10,-172Z'), '#d9b64a'), fl(t.on('M-18,-128 C-8,-134 0,-124 -8,-116 C-16,-112 -24,-120 -18,-128Z'), BLOOD)] : [])] }),
    head: f => zhead(f, { skin: Z, ears: POD, scalp: T => [fl('M-46,-310 L46,-310 L46,-262 L-46,-262Z', '#3b2413', .5), ...(T.see ? [fl(T.m('M-9,-310 L35,-310 L35,-256 L-9,-256Z'), Z[0])] : [])], hair: F => hair3(F, [...ring(10, -338, 17, 17, 4), ...ring(27, -326, 17, 17, 7, 0, .5), ...ring(36, -309, 16, 15, 9), ...ring(35, -294, 12, 11, 10, 0, .5)], '#5a3519', '#331a09', '#96622f'),
      face: T => [...T.eye(-13, 9.5), ...T.eye(14, 9.5), ...BROWS(T, '#331a09'), ...NOSE(T), part(T.m('M-4,-236 C6,-232 20,-232 30,-238 C28,-222 20,-217 12,-217 C4,-218 -2,-226 -4,-236Z'), '#3c0a0e', [fl(T.m('M-6,-240 L34,-242 L30,-230 C20,-227 6,-227 -3,-230Z'), '#f2e8b8'), ln(T.m('M5,-238 L5,-228 M14,-238 L14,-228 M22,-238 L22,-229'), 1.6, '#8a7f52')], 3.5)] }) })],
  spuck: [kind({ key: 'spuck', text: true, skin: SICK, A: ARMS(SICK), ...cloth('#6b4a2e', '#48301b', '#2c1c0e'), foot: two(SNEAK('#3b3f48', '#23262d')), legs: LEGS(.42, .7), cuff: CUFF('#e8dcb8', '#b7a87c', false), fist: l => l < 0,
    arm: (st, l) => l < 0 ? { a: -.55 + .1 * sin(2 * st.T) - st.wind * .6, b: -1.35, out: .15 } : reach(-1.2)(st, l), hold: (st, l, t) => { if (l < 0) t.hang(.25 * cos(t.f), 1.1, 'shaker', SHAKER) },
    body: f => zbody(f, .92, { skin: SICK, col: '#e8dcb8', dark: '#b7a87c', belly: 1.25, hem: -102, on: t => t.see ? [...t.word('WHEY', -152, 20, '#8a5a34'), fl(t.on('M-4,-200 C8,-204 16,-196 12,-184 C16,-168 8,-160 6,-172 C2,-160 -6,-166 -2,-180 C-8,-188 -8,-196 -4,-200Z M14,-134 C24,-138 28,-126 20,-120 C12,-118 8,-128 14,-134Z'), '#8a5a34'), ln(t.on('M-30,-112 C-16,-104 16,-104 30,-112'), 2.4, '#a5956a')] : [ln(t.out('M0,-190 L0,-110'), 2, '#a5956a')] }),
    head: f => zhead(f, { skin: SICK, lid: '#6d8430', hair: F => hair3(F, [...ring(9, -307, 10, 13, 3), ...ring(28, -296, 11, 13, 7), ...ring(35, -280, 8, 12, 9, 55)], '#c98b3b', '#7d4f16'),
      face: T => [...T.eye(-13, 9), ...T.eye(14, 11), ...BROWS(T, '#7d4f16'), ...NOSE(T), part(T.m('M2,-236 C8,-242 20,-242 26,-236 C28,-226 20,-220 14,-220 C6,-220 0,-228 2,-236Z'), '#4a2a10', [fl(T.m('M4,-230 C10,-234 18,-234 25,-230 L24,-216 L4,-216Z'), '#8a5a34')], 3.5), fl(T.m('M8,-224 L18,-224 C18,-214 16,-208 14,-204 C11,-208 9,-214 8,-224Z'), '#8a5a34')] }) })],
  rentner: [kind({ key: 'rentner', wide: 96, tall: 124, skin: GREY, A: ARMS(GREY), kA: .6, shoulder: 43, lean: .24, rest: 1.1, windT: .75, ...cloth('#7a6a55', '#54483a', '#352c22', { neat: true }), foot: two(SNEAK('#8b3a3a', '#5c2222')), legs: LEGS(.32, .4), cuff: CUFF('#dfe6ea', '#a9b4bb', false), fist: l => l < 0,
    arm: (st, l) => l < 0 ? { a: st.hit ? mix(-.6, -1.45, st.hit) : mix(-.62 + (st.walk ? .18 * sin(st.T) : 0), -2.5, st.wind), b: mix(-.55, -.15, Math.max(st.wind, st.hit)), out: .05 } : { a: .35, b: -.9 - st.wind * .5, out: .05 },
    // Gehstock: am Boden, beim Ausholen hoch über dem Kopf, beim Schlag nach vorn
    hold: (st, l, t) => { if (l > 0) return; const a = st.hit ? mix(-.1, -1.62, st.hit) : mix(-.12 - (st.walk ? .1 * sin(st.T) : 0), -3.5, st.wind), [dx, dy] = t.swing(1, a, .55); at(t.c, t.grip[0], t.grip[1], Math.atan2(-dx, dy), () => { t.c.scale(-1, Math.max(.45, Math.hypot(dx, dy)) * (.9 + st.hit * .4)); put(t.c, t.res, 'stock', CANE, { white: t.white }) }) },
    body: f => zbody(f, .84, { skin: GREY, col: '#c9b48a', dark: '#96825a', on: t => t.see ? [part(t.on('M-14,-212 L0,-176 L14,-212Z'), '#dfe6ea', [], 2.6), part(t.on('M-5,-196 L5,-196 L8,-176 L0,-166 L-8,-176Z'), '#8b3a3a', [], 2.4), ln(t.on('M0,-166 L0,-96'), 2.6), fl([-150, -132, -114].map(y => t.on(ell(6, y, 3, 3))).join(' '), '#5c4a2a'), ln(t.on('M-34,-136 L-14,-136 L-14,-118 L-34,-118 M18,-136 L36,-136'), 2.2, '#7d6a42'), ln(t.on('M-40,-158 L-22,-158 M22,-158 L40,-158 M-40,-150 L-22,-150 M22,-150 L40,-150'), 2, '#b39c6c')] : [ln(t.out('M-34,-156 L34,-156 M-34,-148 L34,-148'), 2, '#a5905f')] }),
    head: f => zhead(f, { skin: GREY, lid: '#6d7a58', hair: F => hair3(F, [...ring(36, -268, 9, 10, 10, 72), ...ring(35, -254, 9, 9, 10, 92)], '#eceff0', '#aab2b6', '#fff'),
      face: T => [...T.eye(-13, 8.5), ...T.eye(14, 8.5), ...LENS(T), ln(T.m('M-14,-275 C-6,-280 4,-279 8,-274 M19,-274 C25,-280 34,-280 38,-276'), 6, '#eceff0'), part(T.m('M8,-254 C4,-244 8,-238 14,-238 C21,-238 24,-244 19,-254'), GREY[2], [], 2.8), ln(T.m('M4,-221 C10,-218 16,-218 22,-222'), 3), part(T.m('M-8,-228 C-4,-240 8,-240 13,-236 C18,-240 30,-240 34,-228 C26,-231 18,-231 13,-230 C8,-231 0,-231 -8,-228Z'), '#eceff0', [], 3)],
      top: T => { const x = px(T.f, 27, 0), rim = [part(ell(x, -281, 17 + 9 * Math.abs(T.q), 6 + 3 * Math.max(0, T.s)), '#5e5040', [], 4)], dome = [part(xy('M-40,-280 C-42,-312 -14,-318 0,-316 C22,-318 42,-310 40,-280 C20,-274 -20,-274 -40,-280Z', (a, y) => [a + (y < -300 ? T.q * 8 : 0), y]), '#7a6a55', [fl('M-46,-320 L-18,-320 C-26,-300 -24,-284 -20,-270 L-46,-270Z', '#54483a'), ln('M-24,-306 L-24,-278 M-8,-314 L-8,-276 M8,-314 L8,-276 M24,-308 L24,-278 M-40,-296 L40,-296', 1.8, '#9c8a70')])]; return T.s < 0 ? [...rim, ...dome] : [...dome, ...rim] } }) })],
  bulk: [kind({ key: 'bulk', text: true, tall: 104, K: .345, kA: 1.55, shoulder: 84, hip: 28, kL: 1.15, hand: 1.35, shadow: 96, windT: .6, thigh: two(SHORTS('#5b3e8f', '#3c2766', '#cfd3da')), shin: two(BARE(Z)), foot: two(SNEAK('#23262d', '#101217')), legs: LEGS(.42, .6), fist: () => true,
    arm: (st, l) => ({ a: st.hit ? mix(-.4, -.8, st.hit) : mix(-.18 + (st.walk ? .3 * sin(st.T) * l : 0), -2.7, st.wind), b: mix(-.5, -.2, Math.max(st.wind, st.hit)), out: .3 - st.wind * .15, out2: -.1 }),
    body: f => zbody(f, 1.62, { skin: Z, tank: true, col: '#cfd3da', dark: '#969ba6', torn: true, hem: -102, on: t => [...t.word('NO PAIN', -132, 24, '#e3262e'), ...MUSCLE(3, '#7f8591')(t), ...GORE(t)] }),
    head: f => zhead(f, { skin: Z, scalp: () => [fl('M-46,-310 L46,-310 L46,-278 L-46,-278Z', '#26331a', .4)], face: T => [...T.eye(-13, 8), ...T.eye(14, 8), ln(T.m('M-16,-274 L9,-264 M17,-264 L42,-274'), 7, '#34481c'), ...NOSE(T), part(T.m('M-10,-236 C4,-240 24,-240 36,-236 C34,-222 24,-217 13,-217 C2,-217 -8,-222 -10,-236Z'), '#3c0a0e', [fl(T.m('M-12,-240 L38,-240 L36,-230 L-10,-230Z M-6,-214 L32,-214 L30,-224 L-4,-224Z'), '#f2e8b8'), ln(T.m('M0,-240 L0,-214 M9,-240 L9,-214 M18,-240 L18,-214 M27,-240 L27,-214 M-10,-227 L36,-227'), 2, '#6b5f38')], 3.5)] }) })],
  curl: [kind({ key: 'curl', text: true, K: .27, kA: 1.15, shoulder: 60, hand: 1.1, shadow: 66, thigh: two(SHORTS('#333843', '#1e222b', '#ffcc2b')), shin: two(BARE(Z, '#ffcc2b')), foot: two(SNEAK('#ffcc2b', '#c48f10')), legs: LEGS(.42, .7), fist: () => true,
    arm: (st, l) => ({ a: st.hit ? mix(-.2, -1.5, st.hit) : mix(-.16, .5, st.wind), b: st.hit ? mix(-1.6, -.1, st.hit) : mix(-1.35 - .85 * sin((st.walk ? st.T : 0) + (l > 0 ? PI : 0)), -1.8, st.wind), out: .14 }), hold: (st, l, t) => t.hang(t.r, .95, 'kurz', IRON.kurz),
    body: f => zbody(f, 1.15, { skin: Z, tank: true, col: '#1f7a6d', dark: '#114f46', on: t => [...t.word('BIZEPS', -130, 18, '#fff6df'), ...MUSCLE(2.6, '#0b3a33')(t), ...GORE(t)] }),
    head: f => zhead(f, { skin: Z, hair: F => hair3(F, [...ring(9, -306, 12, 12, 3), ...ring(26, -299, 12, 11, 7), ...ring(35, -270, 8, 12, 9, 75), ...ring(34, -256, 7, 10, 9, 105)], '#23262d', '#4a4f5a'), face: T => [...T.eye(-13, 9), ...T.eye(14, 9), ln(T.m('M-16,-272 L9,-265 M17,-265 L42,-272'), 6, '#23262d'), ...NOSE(T), part(T.m('M-4,-234 C6,-238 22,-238 30,-234 L28,-222 C20,-219 6,-219 -2,-222Z'), '#f2e8b8', [ln(T.m('M5,-240 L5,-216 M13,-240 L13,-216 M21,-240 L21,-216 M-6,-228 L32,-228'), 1.8, '#6b5f38')], 3.5)],
      top: () => [part('M-39,-291 C-18,-285 18,-285 39,-291 L38,-278 C18,-272 -18,-272 -38,-278Z', '#e3262e', [fl('M-44,-296 L-20,-292 L-20,-270 L-44,-274Z', BLOOD)], 4)] }) })],
  influ: [kind({ key: 'influ', text: true, tall: 104, kA: .56, shoulder: 40, hip: 17, kL: .78, hand: .82, shadow: 50, ...cloth('#d9527e', '#a02f57', '#6e1838', { stripe: '#fff', neat: true }), foot: two(SNEAK('#fff', '#c9ccd4')), legs: LEGS(.48, .9), fist: l => l < 0,
    arm: (st, l) => l < 0 ? { a: -1.35 + .06 * sin(2 * st.T) - st.wind * .5, b: -.75, out: .2 } : st.wind || st.hit ? reach(-1.3)(st, l) : { a: .25, b: -1.5 + .1 * sin(2 * st.T), out: .3, out2: -.25 }, hold: (st, l, t) => { if (l < 0) t.hang(.12 * cos(t.f), 1.1, 'licht', LIGHT) },
    body: f => zbody(f, .74, { skin: Z, col: '#ffffff', dark: '#c9ccd4', hem: -128, on: t => [...t.word('LINK IN', -166, 15, '#d9527e'), ...t.word('BIO', -149, 18, '#d9527e')] }),
    head: f => zhead(f, { skin: Z, lid: '#b04a86', hair: F => hair3(F, [...ring(8, -309, 15, 12, 3), ...ring(25, -301, 15, 12, 7), ...ring(35, -284, 11, 16, 9, 48), ...ring(37, -250, 11, 32, 10, 78), ...ring(34, -222, 10, 26, 8, 105)], '#f3cf62', '#b98a1e'), face: T => [...T.eye(-13, 10), ...T.eye(14, 10), ln(T.m('M-22,-268 L-27,-274 M-17,-271 L-20,-278 M44,-271 L48,-277'), 3), ln(T.m('M-12,-277 C-4,-282 4,-280 8,-277 M19,-277 C24,-281 32,-282 38,-277'), 3.4, '#8a6212'), ...NOSE(T), part(T.m('M2,-233 C7,-239 11,-238 14,-235 C17,-238 21,-239 26,-233 C22,-223 6,-223 2,-233Z'), '#e0457b', [ln(T.m('M2,-232 C10,-229 18,-229 26,-232'), 2, '#7a1a3e')], 3)] }) })],
}

// ---------- Bosse ----------
const bossArm = (st, l) => st.flex ? { a: mix(-.2, -2.85, st.flex), b: -.25, out: .25 } : st.fling ? { a: mix(-.3, -2.7, st.fling), b: -.5, out: .2 } : { a: st.hit ? mix(-.5, -.55, st.hit) : st.rush ? -1.3 + .15 * sin(st.T * 2) * l : -.2 + (st.walk ? .32 * sin(st.T) * l : 0), b: st.hit ? -.1 : -.55, out: .3, out2: -.1 }
const PAPER = [part('M-30,-44 L26,-48 L32,34 L-26,40Z', '#fff6df', [fl('M-34,-50 L-20,-50 L-16,44 L-32,44Z', '#d8cca8'), text('VERTRAG', 1, -28, 14, '#e3262e', -.05), ln('M-20,-16 L22,-19 M-19,-6 L23,-9 M-19,4 L20,1', 2.4, '#8a826a'), text('24 MONATE', 2, 22, 11, INK, -.05)])]
const LOOP = ell(-8, 0, 9, 6) + ' M1,0 C10,-7 14,-6 22,1', STRAP = [box('M-22,-12 L30,12'), ln(LOOP, 9), ln(LOOP, 5, '#ffcc2b')]
const boss = o => kind({ kA: 1.75, shoulder: 92, hand: 1.5, shadow: 100, legs: LEGS(.5, .8), arm: bossArm, fist: () => true, lean: .06, ...o })
const ANGRY = (T, col) => [...T.eye(-13, 10), ...T.eye(14, 10), ln(T.m('M-17,-278 L9,-266 M17,-266 L43,-278'), 7, col), ...NOSE(T), ...MAW(T)]
const BOSS = [
  boss({ key: 'vorsatz', thigh: two(SHORTS('#23262d', '#101217', '#fff')), shin: two(BARE(Z)), kL: .62, hip: 20, foot: two(SNEAK('#e3262e', BLOOD)), // Leg Day war nie
    body: f => zbody(f, 1.75, { skin: Z, tank: true, col: '#ffcc2b', dark: '#d99a10', on: t => [...MUSCLE(3, '#a8740a')(t), ...t.word('ICH ZIEH', -140, 20, INK), ...t.word('DURCH!', -117, 24, '#e3262e'), ...GORE(t)] }), head: f => zhead(f, { skin: Z, hair: TUFTS, face: T => ANGRY(T, '#3f5724'), top: CONE(['#e3262e', BLOOD]) }) }),
  boss({ key: 'vertrag', ...cloth('#fff6df', '#cfc4a4', '#9c9172', { neat: true }), kL: .72, hip: 20, foot: two(SNEAK('#23262d', '#101217')), cuff: CUFF('#2f6fde', '#1d489c', false), hold: (st, l, t) => { if (l > 0) t.hang(.1, 1.35, 'papier', PAPER) },
    body: f => zbody(f, 1.75, { skin: Z, col: '#2f6fde', dark: '#1d489c', on: t => [...(t.see ? [part(t.on('M-16,-214 L0,-178 L16,-214Z'), '#fff', [], 3), part(t.on('M-5,-200 L5,-200 L9,-130 L0,-118 L-9,-130Z'), '#e3262e', [ln(t.on('M-8,-170 L8,-178 M-9,-150 L9,-158'), 3, '#fff')], 3), part(t.on('M14,-168 L38,-168 L38,-154 L14,-154Z'), '#fff', [ln(t.on('M18,-161 L34,-161'), 2.4, '#8a826a')], 2.6)] : [ln(t.out('M0,-196 L0,-104 M-36,-170 C-24,-164 24,-164 36,-170'), 3, '#163a80')]), ...GORE(t)] }),
    head: f => zhead(f, { skin: Z, hair: F => hair3(F, [...ring(7, -307, 15, 11, 3), ...ring(25, -300, 15, 10, 8), ...ring(35, -284, 10, 12, 10, 42), ...ring(35, -266, 8, 12, 9, 85), ...ring(33, -250, 8, 11, 9, 115)], '#23262d', '#565c69'), face: T => ANGRY(T, '#23262d') }) }),
  // Thomas: aufgepumpter Gartenzwerg
  boss({ key: 'thomas', kA: 1.9, shoulder: 96, shadow: 112, kL: 1.5, hip: 32, ...cloth('#5b3e2a', '#3b2616', '#21140a', { neat: true }), foot: two(SNEAK('#23262d', '#101217')), cuff: CUFF('#2f6fde', '#1d489c', true), hold: (st, l, t) => { if (st.fling > 0) t.hang(st.T * 9 * l, 2.2, 'zughilfe', STRAP) },
    body: f => zbody(f, 1.85, { skin: Z, col: '#2f6fde', dark: '#1d489c', belly: 1.25, hem: -84, on: t => [part(t.out('M-60,-118 L60,-118 L60,-100 L-60,-100Z'), '#23262d', [fl(t.out('M-60,-118 L-28,-118 L-28,-100 L-60,-100Z'), '#101217')], 3.5), ...(t.see ? [part(t.on('M-13,-121 L13,-121 L13,-97 L-13,-97Z'), '#ffcc2b', [], 3.5), part(t.on('M-6,-115 L6,-115 L6,-103 L-6,-103Z'), '#23262d', [], 2)] : []), ...(t.see ? [] : MUSCLE(3, '#163a80')(t))] }),
    head: f => zhead(f, { skin: Z, hair: F => hair3(F, [...ring(35, -272, 9, 12, 10, 70), ...ring(36, -254, 10, 14, 10, 78), ...ring(33, -234, 10, 15, 9, 110)], '#b9bdc4', '#7d828c'), face: T => [...T.eye(-13, 10), ...T.eye(14, 10), ln(T.m('M-18,-274 L9,-265 M17,-265 L44,-274'), 8, '#d3d6db')],
      top: T => { const d = s => xy(s, (x, y) => [x - Math.max(0, -y / 96) ** 2 * (T.q * 26 + 4), y - 285]); return [part(d('M-44,4 C-38,-36 -16,-72 0,-96 C16,-72 38,-36 44,4 C20,12 -20,12 -44,4Z'), '#e3262e', [fl(d('M-52,10 L-50,-20 L0,-100 C-16,-60 -22,-20 -20,14Z'), BLOOD), ln(d('M-30,-30 C-12,-22 8,-24 22,-36 M-16,-58 C-4,-52 6,-54 12,-62'), 3, '#8c1018')]), part(d('M-46,-2 C-20,8 20,8 46,-2 L46,12 C20,21 -20,21 -46,12Z'), '#fff6df', [fl(d('M-50,-6 L-24,-4 L-24,22 L-50,20Z'), '#cfc4a4')], 4)] } }),
    // Der Bart hängt vor der Brust
    over: f => { const s = clamp(Math.abs(sin(f)), .55, 1), x0 = cos(f) * 26, d = p => xy(p, (x, y) => [x * s + x0 * clamp((y + 262) / 30, .5, 1), y]); return [part(d('M-34,-252 C-48,-214 -44,-176 -30,-150 L-22,-162 L-14,-132 L-5,-148 L2,-112 L10,-146 L18,-130 L24,-160 L32,-150 C46,-176 48,-214 34,-252 C22,-238 -22,-238 -34,-252Z'), '#b9bdc4', [fl(d('M-52,-256 L-26,-246 C-34,-206 -30,-170 -18,-120 L-52,-130Z'), '#8d929c'), ln(d('M-20,-222 C-26,-204 -22,-186 -18,-172 M-4,-218 C-8,-196 -4,-170 0,-142 M12,-220 C16,-200 12,-182 14,-160 M26,-224 C32,-206 28,-188 26,-174'), 2.6, '#7d828c')]),
      part(d('M0,-236 C-10,-246 -30,-244 -40,-230 C-26,-224 -8,-224 0,-230 C8,-224 26,-224 40,-230 C30,-244 10,-246 0,-236Z'), '#d3d6db', [ln(d('M-30,-232 C-20,-236 -12,-236 -6,-233 M30,-232 C20,-236 12,-236 6,-233'), 2, '#9a9fa8')]), part(ell(x0 * 1.15, -246, 9, 8), Z[0], [fl(ell(x0 * 1.15 + 2, -249, 4, 3), Z[2])], 3.5)] } }),
]

// ---------- Auf den Bildschirm ----------
// Ganze Zombies als fertige Bilder, sonst ruckelt es bei großen Horden. Das am längsten ungenutzte Bild fliegt zuerst raus
const STEPS = 12, baked = new Map(), sheet = document.createElement('canvas'), ink = sheet.getContext('2d', { willReadFrequently: true }); let pixels = 0
function bake(key, res, [x, y, w, h], draw) {
  const W = Math.ceil(w * res), H = Math.ceil(h * res); if (sheet.width < W || sheet.height < H) { sheet.width = Math.max(W, sheet.width); sheet.height = Math.max(H, sheet.height) }
  ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, W, H); ink.save(); ink.scale(res, res); ink.translate(-x, -y); draw(ink); ink.restore()
  // leeren Rand wegschneiden, das halbiert den Speicher
  const d = new Uint32Array(ink.getImageData(0, 0, W, H).data.buffer); let l = W, t = H, r = 0, b = 0
  for (let v = 0, n = 0; v < H; v++) for (let u = 0; u < W; u++, n++) if (d[n]) { if (u < l) l = u; if (u > r) r = u; if (v < t) t = v; b = v }
  const cv = document.createElement('canvas'); cv.width = Math.max(1, r - l + 1); cv.height = Math.max(1, b - t + 1); cv.getContext('2d').drawImage(sheet, -l, -t)
  const o = { cv, x: x + l / res, y: y + t / res, w: cv.width / res, h: cv.height / res }; baked.set(key, o); pixels += cv.width * cv.height
  for (const [k, v] of baked) { if (pixels < 32e6) break; baked.delete(k); pixels -= v.cv.width * v.cv.height } // rund 130 MB
  return o
}
// Bewegung je Zombie: Blickrichtung dreht weich, Schritte passen zur Strecke
const moves = new WeakMap(), frame = { t: -1, ms: 0 }
function follow(z, t, face, stride) {
  let m = moves.get(z); if (!m) moves.set(z, m = { t, x: z.x, y: z.y, f: face, g: z.id * 50, v: 99, state: '', since: 9 })
  const dt = clamp(t - m.t, 0, .1); if (dt) { const d = Math.hypot(z.x - m.x, z.y - m.y); m.v += (d / dt - m.v) * (1 - Math.exp(-10 * dt)); m.g += Math.min(d, 12) * stride; m.f = swivel(m.f, face, 1 - Math.exp(-9 * dt)); m.since += dt }
  m.t = t; m.x = z.x; m.y = z.y
  return m
}
const strideOf = S => TAU / (440 * S.K * sin(Math.min(1.2, -S.legs({ walk: true, T: PI / 2, hit: 0 })[1].a))) // Schrittwinkel je Strecke
function zombie(c, z, t) {
  if (z.type === 'boss') return drawBoss(c, z, t)
  const looks = KIND[z.type], S = looks[Math.floor(z.id * 97) % looks.length], white = z.flash > 0
  const m = z.max ? follow(z, t, z.face, S.stride ??= strideOf(S)) : Object.assign(moves.get(z) || moves.set(z, {}).get(z), { f: z.dir < 0 ? PI : 0, g: t * 9 + z.id * 50, v: 99 }) // ohne Leben: Deko im Menü
  const since = (S.rest || .55) - z.rest
  let pose = z.stun > 0 ? 'x' : z.wind > 0 ? 'w' + clamp(Math.floor((1 - z.wind / (S.windT || .4)) * 4), 0, 3) : z.rest > 0 && since < .36 ? 's' + clamp(Math.floor(since / .09), 0, 3) : m.v < 7 ? 'i' : Math.floor((m.g / TAU % 1) * STEPS)
  if (white) pose = pose >= 0 ? (pose < STEPS / 2 ? 3 : 9) : { w: 'w2', s: 's1' }[pose[0]] || pose // der Blitz ist kurz, wenige Bilder reichen
  const turn = Math.round(m.f / (PI / 4)), left = Math.abs(turn) > 2, f = (left ? Math.sign(turn) * 4 - turn : turn) * PI / 4, res = resOf(c), k = S.K / ZK, w = (S.wide || 66) * k, h = (S.tall || 98) * k // links ist rechts gespiegelt
  const key = [S.key, pose, f.toFixed(1), left && S.text ? 'l' : '', white ? 'w' : '', res.toFixed(2)].join(); let b = baked.get(key)
  if (b) { baked.delete(key); baked.set(key, b) } else {
    if (frame.t !== t) { frame.t = t; frame.ms = 0 }
    if (m.b && frame.ms > 3) b = m.b // in diesem Bild schon genug gezeichnet: kurz die letzte Haltung behalten
    else {
      const start = performance.now(), p = String(pose), i = +p[1], walk = pose >= 0
      b = bake(key, res, [-w, -h, w * 2, h + 14 * k], g => doll(g, S, { walk, T: walk ? pose / STEPS * TAU : 0, wind: p[0] === 'w' ? 1 - (1 - (i + 1) / 4) ** 2 : 0, hit: p[0] === 's' ? [.9, 1, .6, .2][i] : 0 }, f, { white, dir: left ? -1 : 1 }))
      frame.ms += performance.now() - start
    }
  }
  m.b = b
  c.save(); if (z.stun > 0) c.rotate(sin(t * 20) * .12); if (left) c.scale(-1, 1); c.drawImage(b.cv, b.x, b.y, b.w, b.h); c.restore()
}
// Schild des Curlers: zeigt, von wo Schläge geblockt werden
function guardArc(c, z) { c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(0, -14, 38, 30, 0, z.face - 1, z.face + 1); c.stroke() }
// Gehackt: grüne Zeichen flimmern über dem Kopf, dazu ein Ring am Boden
function hackMark(c, z, t) {
  const h = z.r > 20 ? 118 : 92; if (z.hack < 1 && sin(t * 26) > 0) return
  c.save(); c.strokeStyle = '#5df0a8'; c.lineWidth = 3; c.setLineDash([7, 5]); c.lineDashOffset = -t * 40; c.beginPath(); c.ellipse(0, 0, z.r + 12, (z.r + 12) * .5, 0, 0, TAU); c.stroke(); c.setLineDash([])
  c.font = '700 13px monospace'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.fillStyle = '#5df0a8'; c.lineJoin = 'round'
  for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3 + z.id) % 1, s = (Math.floor(t * 9 + z.id * 99) + i * 5) % 7 < 3 ? '0' : '1', x = (i - 1) * 11; c.globalAlpha = 1 - u; c.strokeText(s, x, -h - u * 20); c.fillText(s, x, -h - u * 20) }
  c.restore()
}
// Bosse gibt es nur einzeln, sie werden in jedem Bild frisch bewegt
function drawBoss(c, z, t) {
  const S = { ...BOSS[z.tier], K: z.r * .0092 }, rush = z.state === 'charge', m = follow(z, t, rush || z.state === 'chargeWind' ? z.ca : z.face, strideOf(S))
  if (z.state !== m.state) { m.last = m.state; m.state = z.state; m.since = 0 }
  const e = k => smooth(clamp(m.since / k, 0, 1)), after = z.state === 'chase' && (m.last === 'slamWind' || m.last === 'throwWind') ? 1 - smooth(clamp((m.since - .15) / .35, 0, 1)) : 0
  const st = { walk: z.state === 'chase' && !after && m.v > 7 || rush, T: z.state === 'throwWind' ? t : m.g, wind: z.state === 'chargeWind' ? e(.5) : 0, hit: after, flex: z.state === 'slamWind' ? e(.5) : 0, fling: z.state === 'throwWind' ? e(.4) : 0, rush, lean: rush ? .35 : z.state === 'slamWind' ? -.12 : 0, air: sin(t * 2.4) * 1.5 }
  c.save(); if (z.state === 'chargeWind') c.translate(sin(t * 50) * 2, 0)
  if (z.state === 'down') c.rotate((cos(m.f) < 0 ? -1 : 1) * 1.15 * e(.25))
  doll(c, S, st, m.f, { white: z.flash > .095 }); c.restore()
  if (z.state !== 'down') return
  c.fillStyle = '#ffcc2b'; c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round'
  for (let i = 0; i < 4; i++) { const a = t * 4 + i * PI / 2; c.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 4 : 9, b = j * PI / 5 - PI / 2; c.lineTo(cos(a) * z.r * .9 + cos(b) * r, -z.r * 1.5 + sin(a) * 12 + sin(b) * r) } c.closePath(); c.fill(); c.stroke() }
}
// ---------- Helfer: Trainingspartner und Kunden ----------
const TAN = ['#a86b43', '#7a4526', '#cf9468'], PALE = ['#f3c6a0', '#cf9270', '#ffe2c8'], HUMAN = skin => { const A = ARM(1, skin); return { up: A.up, fore: A.fore, fist: A.fist } }
const LOOK = (T, l, r, iris) => { const z = pz(T.f, 32, l) / 34; if (z < .12) return []; const x = T.on(l), n = clamp(z * 1.15, .35, 1); const y = -260 + T.look * 4, v = y + 1 + T.look * 3; return [part(ell(x, y, r * n, r + .5), '#fff', [fl(ell(x + T.q * 3.2 * n, v, 4.8 * n, 5.8), iris), fl(ell(x + T.q * 3.2 * n, v, 2.6 * n, 3.3), INK), fl(ell(x + T.q * 3.2 * n + 1.4, v - 2.6, 1.5, 1.7), '#fff')], 3)] }
const GRIN = T => [part(T.m('M-2,-238 C7,-234 20,-234 29,-240 C27,-229 18,-225 11,-226 C4,-228 -1,-232 -2,-238Z'), '#7d0c14', [fl(T.m('M-4,-241 L33,-243 L29,-234 C20,-230 7,-230 -2,-234Z'), '#fff')], 3)]
const PANT = T => [part(T.m('M4,-236 C8,-240 20,-240 24,-236 C26,-226 20,-222 14,-222 C8,-222 2,-226 4,-236Z'), '#7d0c14', [fl(T.m('M8,-228 C10,-232 18,-232 20,-228 L20,-216 L8,-216Z'), '#f28a8a')], 3), fl(T.m('M-16,-246 C-10,-250 -4,-246 -6,-241 C-10,-237 -18,-240 -16,-246Z M32,-246 C36,-250 42,-246 41,-241 C37,-237 31,-240 32,-246Z'), '#ff6a5f', .5)]
const SNUB = T => [ln(T.m('M14,-258 C18,-250 18,-247 11,-246'), 2.8)], LID = (T, col) => [ln(T.m('M-10,-274 C-4,-278 4,-276 8,-272 M19,-272 C23,-277 31,-278 37,-274'), 5, col)]
const KAPPE = (a, b) => T => { const x = px(T.f, 32, 0), rim = [part(ell(x, -280, 19 + 11 * Math.abs(T.q), 5 + 4 * Math.max(0, T.s)), b, [], 4)], dome = [part('M-38,-278 C-40,-318 40,-318 38,-278 C20,-271 -20,-271 -38,-278Z', a, [fl('M-44,-320 L-18,-320 C-26,-300 -24,-284 -20,-266 L-44,-266Z', b), ...(T.s > .1 ? [fl(ell(px(T.f, 34, 0), -294, 9 * T.s, 8), '#fff')] : []), fl(ell(0, -309, 5, 3), b)])]; return T.s < 0 ? [...rim, ...dome] : [...dome, ...rim] }
// Hände auf die Knie, wenn sie eine Pause brauchen
const helpArm = (st, l) => st.tired ? { a: -.95, b: -.1, out: .12 } : { a: st.hit && l === st.side ? mix(-.5, -1.5, st.hit) : mix(st.fight ? -.5 : -.08, (st.fight ? -.5 : .05) + .7 * sin(st.T) * l, st.walk ? 1 : 0), b: st.hit && l === st.side ? mix(-1.9, -.05, st.hit) : st.fight ? -1.9 : st.walk ? -1.3 : -.25, out: .1 }
const helper = o => ({ K: ZK, arm: helpArm, fist: () => true, legs: st => st.tired ? [{ a: -.3, b: .5, f: 0 }, { a: -.3, b: .5, f: 0 }] : LEGS(.7, 1.1)(st), lean: .03, hand: .95, ...o })
const mates = new Map(), mate = level => mates.get(level) || mates.set(level, helper({ key: 'kumpel' + level, skin: TAN, A: HUMAN(TAN), kA: .8 + level * .16, shoulder: 50 + level * 6, hand: .95 + level * .06, kL: .95 + level * .05, thigh: two(SHORTS('#23262d', '#101217', '#2f6fde')), shin: two(BARE(TAN, '#2f6fde')), foot: two(SNEAK('#2f6fde', '#1d489c')),
  body: f => zbody(f, .92 + level * .12, { skin: TAN, tank: true, col: '#2f6fde', dark: '#1d489c', on: t => [...t.word('PULL', -132, 20, '#fff'), ...MUSCLE(2.4, '#163a80')(t)] }),
  head: f => zhead(f, { human: true, skin: TAN, hair: F => hair3(F, [...ring(34, -270, 7, 9, 12, 72), ...ring(33, -258, 6, 8, 11, 100)], '#1f1410', '#4a342a'), face: T => [fl(T.m('M-34,-250 C-16,-240 40,-240 60,-250 L46,-206 L-20,-206Z'), '#2a1810', .75), ...LOOK(T, -12.5, 9, '#4a2c17'), ...LOOK(T, 12.5, 9, '#4a2c17'), ...LID(T, '#1f1410'), ...SNUB(T), ...GRIN(T)], top: KAPPE('#2f6fde', '#1d489c') }) })).get(level)
const CLIENTS = [
  helper({ key: 'kunde0', skin: PALE, A: HUMAN(PALE), kA: .55, shoulder: 41, hip: 17, kL: .72, hand: .8, thigh: two(SHORTS('#3b3f48', '#23262d', '#fff')), shin: two(BARE(PALE, '#1fa37a')), foot: two(SNEAK('#fff', '#c9ccd4')), cuff: CUFF('#1fa37a', '#12705a', false),
    body: f => zbody(f, .78, { skin: PALE, col: '#1fa37a', dark: '#12705a', on: t => [...t.word('PROBE-', -160, 16, '#fff'), ...t.word('TRAINING', -144, 15, '#fff')] }),
    head: f => zhead(f, { human: true, skin: PALE, hair: F => hair3(F, [...ring(8, -307, 13, 12, 3), ...ring(26, -299, 13, 12, 7), ...ring(35, -282, 9, 12, 10, 50), ...ring(34, -264, 7, 10, 9, 95)], '#d98a3a', '#9a5a1c'), face: T => [...LOOK(T, -12.5, 9, '#3b7a4a'), ...LOOK(T, 12.5, 9, '#3b7a4a'), ...LENS(T), ...LID(T, '#9a5a1c'), ...SNUB(T), ...PANT(T)] }) }),
  helper({ key: 'kunde1', skin: SKIN.normal, A: HUMAN(SKIN.normal), kA: .58, shoulder: 39, hip: 18, kL: .82, hand: .8, ...cloth('#4b3b6b', '#33274c', '#1f1733', { stripe: '#d9527e', neat: true }), foot: two(SNEAK('#d9527e', '#a02f57')),
    body: f => zbody(f, .74, { skin: SKIN.normal, tank: true, col: '#d9527e', dark: '#a02f57', hem: -112, on: t => t.word('YOGA', -142, 18, '#fff') }),
    head: f => zhead(f, { human: true, skin: SKIN.normal, hair: F => { const h = hair3(F, [...ring(8, -306, 14, 11, 3), ...ring(25, -300, 14, 11, 7), ...ring(35, -284, 10, 13, 10, 52), ...ring(35, -266, 8, 11, 9, 80)], '#3b2416', '#6b4630'), x = px(F, -44, 0), tail = [part(xy('M-8,-300 C-26,-290 -24,-250 -12,-226 C-4,-216 6,-218 10,-230 C18,-256 18,-290 8,-300Z', (a, y) => [a + x, y]), '#3b2416', [ln(xy('M-8,-284 C-12,-262 -6,-244 0,-230 M4,-286 C8,-264 6,-250 4,-236', (a, y) => [a + x, y]), 2.2, '#6b4630')]), part(ell(px(F, -36, 0), -296, 8, 7), '#ffcc2b', [], 3.5)]; return sin(F) > 0 ? { back: [...tail, ...h.back], front: h.front } : { back: h.back, front: [...h.front, ...tail] } }, face: T => [...LOOK(T, -12.5, 9.5, '#3b6fb0'), ...LOOK(T, 12.5, 9.5, '#3b6fb0'), ln(T.m('M-16,-268 L-21,-273 M40,-270 L45,-275'), 2.8), ...LID(T, '#3b2416'), ...SNUB(T), ...PANT(T)] }) }),
  helper({ key: 'kunde2', skin: PALE, A: HUMAN(PALE), kA: .78, shoulder: 52, hip: 25, kL: 1, shadow: 66, thigh: two(SHORTS('#6b6f78', '#4a4d55', '#fff')), shin: two(BARE(PALE, '#f08a1d')), foot: two(SNEAK('#23262d', '#101217')), cuff: CUFF('#f08a1d', '#b55f0b', false),
    body: f => zbody(f, 1, { skin: PALE, col: '#f08a1d', dark: '#b55f0b', belly: 1.5, hem: -100, on: t => [...t.word('MASSE-', -156, 17, '#fff'), ...t.word('PHASE', -138, 18, '#fff'), ...(t.see ? [fl(t.on('M-12,-190 C-4,-182 6,-182 14,-190 C12,-172 4,-166 0,-164 C-6,-168 -12,-176 -12,-190Z'), 'rgba(110,50,0,.35)')] : [])] }),
    head: f => zhead(f, { human: true, skin: PALE, hair: F => hair3(F, [...ring(35, -270, 7, 9, 11, 75), ...ring(34, -258, 7, 8, 10, 95)], '#7d828c', '#565c69'), face: T => [fl(T.m('M-34,-246 C-16,-238 40,-238 60,-246 L46,-206 L-20,-206Z'), '#7d828c', .35), ...LOOK(T, -12.5, 8.5, '#5b6b80'), ...LOOK(T, 12.5, 8.5, '#5b6b80'), ...LID(T, '#565c69'), ...SNUB(T), ...PANT(T)], top: () => [part('M-39,-288 C-18,-282 18,-282 39,-288 L38,-276 C18,-270 -18,-270 -38,-276Z', '#fff', [fl('M-44,-292 L-20,-288 L-20,-268 L-44,-272Z', '#c9ccd4'), ln('M-40,-282 C-18,-276 18,-276 40,-282', 2.4, '#e3262e')], 4)] }) }),
]
// b: Helfer aus der Spiellogik, level: Stufe des Trainingspartners, n: welcher Kunde
function drawHelper(c, b, t, level, n) {
  const S = b.kind === 'kumpel' ? mate(level) : CLIENTS[n % 3]; b.id ??= n * .37
  const m = follow(b, t, b.face, S.stride ??= strideOf(S)); m.side ??= 1
  if (b.swing > (m.swing || 0) + .01) { m.at = t; m.side *= -1 } m.swing = b.swing
  const walk = b.moving && m.v > 12, st = { walk, T: m.g, wind: 0, hit: b.rest ? 0 : punch((t - (m.at ?? -9)) / .38), side: m.side, fight: t - (m.at ?? -9) < 1.5, tired: b.rest, lean: b.rest ? .55 : walk ? .1 : 0, air: b.rest ? sin(t * 9) * 3 : sin(t * 2.6 + n) }
  c.save(); doll(c, S, st, m.f); c.restore()
  if (b.rest) for (let i = 0; i < 3; i++) { const u = (t * 1.3 + i / 3) % 1, x = cos(m.f) * 22 + (i - 1) * 13, y = -62 + u * 34 - sin(u * PI) * 14; c.globalAlpha = 1 - u; c.beginPath(); c.moveTo(x, y - 6); c.quadraticCurveTo(x + 5, y + 2, x, y + 4); c.quadraticCurveTo(x - 5, y + 2, x, y - 6); c.fillStyle = '#9fd8f2'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.globalAlpha = 1 } // Schweiß
}

// ---------- Wählbare Figuren ----------
// Mittelscheitel: Jede Strähne beginnt am Scheitel, hebt sich an und läuft in Wellen an der Seite nach hinten.
// Je Zeile [Scheitel nach vorn, Höhe dort, Winkel und Höhe oben, Winkel und Höhe an der Seite, Winkel und Höhe der Spitze]
const PARTED = [[31, -297, 42, -307, 76, -286, 104, -262], [27, -305, 58, -317, 92, -290, 120, -250], [17, -313, 76, -324, 108, -292, 134, -243], [5, -319, 98, -326, 126, -290, 148, -239], [-8, -320, 124, -323, 146, -286, 162, -236], [-19, -315, 152, -313, 168, -280, 176, -234]]
function waves(f, style = PARTED, [base, dark, edge, shine] = ['#a9854b', 'rgba(120,86,40,.4)', '#6b4c26', '#dcbf85']) {
  const front = [], back = []
  for (const l of [-1, 1]) style.forEach(([d, y0, a1, y1, a2, y2, a3, y3, l0 = 1.5, R1 = 27], i) => {
    const at3 = (deg, R, y) => [cos(deg / 180 * PI) * R, sin(deg / 180 * PI) * R * l, y], wide = style.R || 39, K4 = [[d, l * l0, y0], at3(a1, R1, y1), at3(a2, wide, y2), at3(a3, wide + 2, y3)], pts = []
    for (let n = 0; n <= 18; n++) { // weich durch die vier Punkte, dazu eine Welle quer zum Haar
      const t = n / 18 * 3, k = Math.min(2, Math.floor(t)), u = t - k, P = j => K4[clamp(j, 0, 3)], v = [0, 1, 2].map(q => { const [p0, p1, p2, p3] = [P(k - 1)[q], P(k)[q], P(k + 1)[q], P(k + 2)[q]]; return .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3) })
      const w = sin(n * .95 + i * 1.3) * (style.wave ?? 2.6) * Math.min(1, n / 6), g = 1 + (w + (n > 15 ? (n - 15) * (style.flick ?? 1.6) : 0)) / 38
      pts.push([px(f, v[0] * g, v[1] * g), v[2] + w * .7, pz(f, v[0], v[1])])
    }
    let run = [], side = null; const flush = () => { if (run.length > 1) (side ? front : back).push({ z: run.reduce((s, p) => s + p[2], 0) / run.length, p: run }) }
    for (const p of pts) { const now = p[2] > -3; if (side !== null && now !== side) { run.push(p); flush(); run = [] } side = now; run.push(p) }
    flush()
  })
  const path = (p, dx = 0, dy = 0, from = 0) => 'M' + p.slice(from).map(([x, y]) => (x + dx).toFixed(1) + ',' + (y + dy).toFixed(1)).join(' L')
  const draw = (l, under) => { l.sort((a, b) => a.z - b.z); return [fingers(l.map(u => path(u.p)), style.thick || 14, base), ...(under ? [fl(under, base)] : []), ...l.flatMap((u, i) => style.fine ? [ln(path(u.p), 1, i % 2 ? dark : edge), ...(i % 4 ? [] : [ln(path(u.p.slice(1, -2), 0, -1.5), 1.3, shine)])] : [ln(path(u.p, 0, 3.5), 5, dark), ln(path(u.p, 0, 6), 1.8, edge), ...(u.p.length > 5 ? [ln(path(u.p.slice(1, -3), 0, -2.5), 2.6, shine)] : [])])] }
  const behind = sin(f) < 0, cap = style.fine ? ell(0, -271, 32, 36) : ell(0, -277, 34, 42)
  return { back: draw(back, behind ? null : style.fine ? ell(0, -276, 32, 30) : ell(0, -284, 35, 34)), front: [...(behind ? [part(cap, base, [fl(ell(-14, -270, 24, 40), dark)])] : []), ...draw(front, behind ? ell(px(f, -14, 0), ...(style.crown || [-300, 13, 20])) : null), ...(style.part === false ? [] : [ln(path([[px(f, 31, 0), -298], [px(f, 18, 0), -312], [px(f, 2, 0), -319], [px(f, -16, 0), -316]].map(p => [...p, 0])), 2.4, edge)])] }
}
// Lange Haare über dem Rücken
function mane(f, end, [base, dark, edge, shine], wavy = 1) {
  const l = [-74, -50, -25, 0, 25, 50, 74].map((deg, i) => { const w = (180 + deg) / 180 * PI, p = Array.from({ length: 12 }, (_, n) => { const u = n / 11, R = Math.min(36, 12 + u * 110) + sin(u * 9 + i) * 3 * u * wavy + u * 5; return [px(f, cos(w) * R - 3, sin(w) * R) + sin(u * 10 + i * 1.4) * 4 * wavy * Math.min(1, u * 2), mix(-314, end + Math.abs(deg) * .22 + i % 2 * 7, u)] }); return { z: pz(f, cos(w), sin(w)), d: 'M' + p.map(q => q.map(v => v.toFixed(1)).join()).join(' L') } }).sort((a, b) => a.z - b.z)
  return [fingers(l.map(u => u.d), 15, base), ...l.flatMap(u => [ln(u.d, 5, dark), ln(u.d, 1.8, edge)]), ln(l.filter((_, i) => i % 2).map(u => u.d).join(' '), 2.2, shine)]
}
const FAIR = ['#f2bd97', '#cd8a66', '#ffdcc0']
const WHO = {
  knax: { key: '', skin: SKIN.normal, shoe, shin: LEG[0], thigh: LEG[1], torso, head },
  // Luh: blonde Wellen, blaugraue Augen, weißes Shirt und rechts ein Holzfuß
  luh: { key: 'luh', skin: FAIR, shoe: SNEAK('#f4f6f8', '#b9c2cc'), shin: a => BARE(a, '#8fa3b5'), thigh: SHORTS('#3d5573', '#283a52', '#f4f6f8'), cuff: CUFF('#f6f4ee', '#c8c6be', false),
    peg: [part('M-9,10 C-8,30 -6,46 -5,60 L6,60 C7,46 9,30 10,10Z', '#b97f45', [fl('M-12,8 L-3,8 C-3,30 -2,46 -1,62 L-12,62Z', '#8a5729'), ln('M3,16 C5,28 1,38 3,54 M-2,20 C-4,30 0,36 -1,48', 1.6, '#7a4a20'), fl(ell(4, 30, 2.4, 3.6), '#7a4a20')]), part('M-8,56 L9,56 L10,67 L-9,67Z', '#33363d', [fl('M-10,54 L-3,54 L-3,69 L-10,69Z', '#1b1e25')], 3.5),
      part('M-18,-10 C-20,2 -16,14 -13,18 L13,18 C16,12 18,0 16,-10Z', '#7a4526', [fl('M-22,-12 L-9,-12 C-11,2 -9,12 -7,20 L-22,20Z', '#54290f'), ln('M-20,4 L18,4', 4, '#d9a552'), fl('M-3,0 L6,0 L6,8 L-3,8Z', '#ffcc2b')])],
    torso: (a, f, kT) => zbody(f, kT, { skin: a, col: '#f6f4ee', dark: '#c8c6be', on: t => [...t.word('LUH', -152, 30, '#3d5573', true), ...(t.see ? [ln(t.on('M-34,-162 C-24,-152 -10,-152 0,-158 C10,-152 26,-152 36,-162'), 2.2, '#b5b2a8'), fl(t.on('M18,-176 L32,-176 L32,-166 L25,-160 L18,-166Z'), '#3d5573'), ln(t.on('M34,-128 C26,-122 18,-120 10,-120 M-34,-122 C-28,-116 -20,-114 -14,-114'), 2.2, '#b5b2a8')] : [])] }),
    head: (a, f, look, veins) => zhead(f, { human: true, skin: a, look, hair: waves,
      face: T => [...LOOK(T, -12.5, 9, '#6f93ad'), ...LOOK(T, 12.5, 9, '#6f93ad'), ln(T.m('M-11,-273 C-4,-277 4,-275 9,-271'), 5, '#7d5f35'), ln(T.m('M18,-271 C23,-275 31,-277 37,-273'), 5, '#7d5f35'), ...SNUB(T), ln(T.m('M2,-234 C9,-229 18,-229 28,-238'), 3), ln(T.m('M9,-226 C13,-224 17,-225 20,-227'), 2.2, '#cd8a66'), fl(T.m('M-17,-246 C-11,-250 -5,-246 -7,-241 C-11,-237 -19,-240 -17,-246Z M32,-246 C36,-250 42,-246 41,-241 C37,-237 31,-240 32,-246Z'), '#ff8f74', .4), ...(veins ? [ln(T.m('M-14,-278 L-9,-272 L-11,-266 M38,-278 L34,-272 L37,-267'), 2, '#a5141c')] : [])] }) },
}
Object.assign(WHO, (() => {
  const SUN = ['#e6c069', 'rgba(170,120,40,.35)', '#a67828', '#fff0b8'], AUBURN = ['#84402a', 'rgba(70,20,8,.35)', '#4a1a0e', '#c26d48'], STRAW = ['#dcb96a', 'rgba(160,115,45,.3)', '#a07a34', '#fbeab4']
  // Je Zeile wie PARTED: leicht gewellt bis auf die Schultern, und straff nach hinten zum Zopf
  const LONG = [[31, -297, 46, -304, 70, -280, 84, -232], [26, -306, 62, -315, 88, -284, 100, -224], [15, -314, 82, -321, 108, -288, 118, -216], [3, -319, 104, -323, 128, -286, 138, -212], [-10, -319, 130, -320, 150, -282, 160, -210]]
  LONG.wave = 4.6
  // glatt und flach mit Mittelscheitel bis auf die Schultern, und dünn nach hinten gekämmt
  const FLAT = Object.assign([[31, -296, 44, -299, 68, -276, 80, -214], [26, -303, 60, -307, 86, -280, 96, -208], [15, -309, 80, -311, 106, -284, 114, -204], [3, -313, 104, -313, 128, -282, 136, -204], [-10, -313, 130, -311, 152, -278, 160, -204]], { wave: .35, R: 37 })
  // feines Haar: zwischen den Eckwerten wird auf viele dünne Strähnen aufgefüllt
  const dense = (rows, n) => rows.flatMap((q, i) => i === rows.length - 1 ? [q] : Array.from({ length: n }, (_, k) => q.map((v, j) => mix(v, rows[i + 1][j], k / n))))
  const SLICK = Object.assign(dense([[31, -298, 30, -307, 166, -293, 174, -238, 1, 9], [30, -298, 56, -306, 152, -289, 162, -239, 9, 15], [27, -296, 74, -303, 140, -283, 150, -241, 17, 23], [21, -292, 86, -296, 130, -275, 138, -245, 24, 30], [13, -286, 98, -285, 122, -266, 128, -249, 30, 34]], 5), { wave: .25, R: 33, thick: 5, part: false, flick: -2.6, crown: [-279, 17, 27], fine: true })
  const LASH = (T, col) => [ln(T.m('M-13,-268 L-19,-273 M-9,-271 L-13,-277 M37,-268 L43,-273 M34,-271 L38,-277'), 2.6), ln(T.m('M-10,-277 C-4,-281 4,-280 8,-276 M19,-276 C23,-281 31,-282 36,-278'), 3.6, col)]
  const LIPS = (T, col) => [part(T.m('M3,-237 C9,-233 19,-233 27,-238 C25,-229 18,-226 13,-226 C8,-226 4,-230 3,-237Z'), '#8a1d2c', [fl(T.m('M1,-240 L30,-241 L27,-234 C19,-231 9,-231 3,-234Z'), '#fff')], 2.8), ln(T.m('M8,-222 C12,-221 16,-221 19,-223'), 2.2, col)]
  const eyes = (T, iris, r = 9.5) => [...LOOK(T, -12.5, r, iris), ...LOOK(T, 12.5, r, iris)], mad = (T, v) => v ? [ln(T.m('M-14,-286 L-9,-280 L-11,-276 M38,-286 L34,-280 L37,-276'), 2, '#a5141c')] : []
  // runde Brille, geht mit dem Blick mit
  const GLASSES = T => { const y = -260 + T.look * 4, rims = [-12.5, 12.5].filter(l => pz(T.f, 32, l) > 4).map(l => ell(T.on(l), y, 13.5 * clamp(pz(T.f, 32, l) / 30, .42, 1), 13.5)).join(' '); return [fl(rims, '#cfe6f2', .22), ln(rims, 3.2, '#2b2e36'), ln(T.m('M9,-262 C11,-265 15,-265 17,-262 M-15,-262 L-24,-264 M41,-262 L50,-264'), 3, '#2b2e36')] }
  const top = (col, dark, edge, front, back, o = {}) => (a, f, kT) => zbody(f, kT, { skin: a, tank: true, col, dark, ...o, on: t => [...(t.see ? [ln(t.on('M-30,-158 C-20,-150 -8,-150 0,-156 C8,-150 20,-150 30,-158'), 2.2, edge), ln(t.on('M32,-128 C26,-122 18,-120 12,-120 M-32,-122 C-26,-116 -20,-114 -14,-114'), 2.2, edge)] : []), ...front(t), ...t.word(back, -112, 20, '#fff', true)] })
  const legs = (col, dark, line, o) => { const [thigh, shin] = TROUSER(col, dark, line, { neat: true, ...o }); return { thigh, shin: () => shin } }
  return {
    kayo: { key: 'kayo', slim: .86, skin: ['#f4c19c', '#d08d68', '#ffe0c6'], shoe: SNEAK('#1fb5b0', '#12807c'), ...legs('#2b2f45', '#191c2c', '#0f1120', { stripe: '#1fb5b0' }),
      torso: top('#1fb5b0', '#12807c', '#0c5f5c', t => t.word('FLEX', -130, 19, '#fff'), 'KAJO'),
      mane: f => mane(f, -168, SUN), head: (a, f, look, veins) => zhead(f, { human: true, skin: a, look, hair: F => waves(F, LONG, SUN),
        face: T => [...eyes(T, '#3f8f6b'), ...LASH(T, '#a67828'), ...SNUB(T), ...LIPS(T, '#d08d68'), fl([[-14, -247], [-9, -250], [-8, -244], [-3, -247], [3, -251], [8, -254], [13, -257], [18, -254], [24, -251], [29, -247], [34, -250], [35, -244], [40, -247], [-13, -241], [39, -241]].map(([x, y]) => T.m(ell(x, y, 1.7, 1.6))).join(' '), '#b56a3c'), ...mad(T, veins)] }) },
    tine: { key: 'tine', slim: .86, skin: SKIN.normal, shoe: SNEAK('#5b3219', '#3a1f0e'), ...legs('#e8dfc8', '#bfb493', '#8f8667', { stripe: '#b98a52' }), shin: () => TROUSER('#5b3219', '#3a1f0e', '#241207', { neat: true })[1],
      torso: top('#1f5c3a', '#123d25', '#0b2a18', t => [...t.word('PULL', -118, 18, '#fff')], 'TINE'),
      mane: f => mane(f, -164, AUBURN, .12), head: (a, f, look, veins) => zhead(f, { human: true, skin: a, look, hair: F => waves(F, FLAT, AUBURN), face: T => [...eyes(T, '#3a97a8'), ...LASH(T, '#5c2413'), ...SNUB(T), ...LIPS(T, '#c97f57'), ...mad(T, veins)] }) },
    // Dail: lila Durag mit Tuch im Nacken
    dail: { key: 'dail', skin: ['#b57d55', '#855434', '#dba880'], shoe: SNEAK('#f4f6f8', '#b9c2cc'), ...legs('#2b2733', '#17141d', '#0d0b11', { stripe: '#8b46c9' }), cuff: CUFF('#26232e', '#131119', false),
      torso: (a, f, kT) => zbody(f, kT, { skin: a, col: '#26232e', dark: '#131119', on: t => [...t.word('HACK', -126, 25, '#5df0a8'), ...(t.see ? [ln(t.on('M-34,-164 C-24,-154 -10,-154 0,-160 C10,-154 26,-154 36,-164'), 2.2, '#0b0a0f')] : []), ...t.word('DAIL', -146, 27, '#b57bea', true)] }),
      mane: f => { const x = px(f, -37, 0), w = 9 + 20 * Math.abs(sin(f)), m = d => xy(d, (a, y) => [a * w + x, y]); return [part(m('M-.9,-256 C-1.1,-236 -1.3,-214 -1.1,-192 C-.4,-184 .4,-184 1.1,-192 C1.3,-214 1.1,-236 .9,-256Z'), '#7a35b8', [fl(m('M-1.6,-260 L-.4,-260 L-.5,-180 L-1.6,-180Z'), '#532080'), ln(m('M.1,-244 C0,-226 .2,-208 .1,-192 M.6,-242 C.6,-224 .8,-208 .7,-194'), 2, '#532080')]), fingers([m('M-.2,-246 C-.8,-230 -1,-214 -1.5,-204'), m('M.2,-246 C.8,-232 1,-218 1.5,-210')], 5, '#b57bea')] },
      head: (a, f, look, veins) => zhead(f, { human: true, skin: a, look, face: T => [...eyes(T, '#4a2c17', 9), ln(T.m('M-11,-272 C-4,-275 4,-273 9,-269 M18,-269 C23,-273 31,-275 37,-272'), 5, '#1f1410'), ...SNUB(T), ...GRIN(T), ln(T.m('M9,-221 C12,-218 16,-218 19,-221'), 4, '#2a1810'), ...mad(T, veins)],
        top: T => { const away = T.s < 0, L = -271 + 30 * (away ? .9 : Math.max(0, T.q)), R = -271 + 30 * (away ? .9 : Math.max(0, -T.q)), mid = away ? -237 : -281, p = d => px(T.f, d, 0).toFixed(1)
          return [part(`M-38,${L.toFixed(1)} C-50,-325 50,-325 38,${R.toFixed(1)} C20,${mid} -20,${mid} -38,${L.toFixed(1)}Z`, '#8b46c9', [fl(`M-46,-322 L-17,-322 C-27,-300 -26,-276 -22,-230 L-46,-230Z`, '#5f2a92'), fl(ell(px(T.f, 14, -13), -300, 12, 6), '#c795f2', .8), ln(`M${p(34)},-284 C${p(30)},-304 ${p(12)},-311 0,-311 C${p(-16)},-311 ${p(-32)},-296 ${p(-36)},-262`, 2.4, '#4b1e78'), ln(away ? 'M-38,-256 C-20,-248 20,-248 38,-256' : `M-38,${(L - 8).toFixed(1)} C-20,-290 20,-290 38,${(R - 8).toFixed(1)}`, 2.2, '#4b1e78')])] } }) },
    till: { key: 'till', slim: .95, skin: FAIR, shoe: SNEAK('#23262d', '#101217'), shin: a => BARE(a, '#ffcc2b'), thigh: SHORTS('#23262d', '#101217', '#ffcc2b'), cuff: CUFF('#ffcc2b', '#d99a10', false),
      torso: (a, f, kT) => zbody(f, kT, { skin: a, col: '#ffcc2b', dark: '#d99a10', on: t => [fl((t.see ? t.on : d => t.on(d, true))('M-60,-150 L60,-150 L60,-136 L-60,-136Z'), '#23262d'), ...(t.see ? [ln(t.on('M0,-194 L0,-96'), 2.4, '#8a5e08'), fl(t.on('M-4,-166 L4,-166 L4,-158 L-4,-158Z'), '#8a909c')] : []), ...t.word('TILL', -160, 24, '#23262d', true)] }),
      head: (a, f, look, veins) => zhead(f, { human: true, skin: a, look, hair: F => waves(F, SLICK, STRAW),
        face: T => [...eyes(T, '#4f86c6', 8.5), ...GLASSES(T), ln(T.m('M-12,-278 C-4,-282 4,-280 9,-277 M18,-277 C23,-280 31,-282 38,-278'), 4.5, '#b08a40'), ...SNUB(T), ...GRIN(T), ...mad(T, veins)] }) },
  }
})())
const strap = (c, k) => { c.save(); c.scale(k, k); put(c, resOf(c), 'zughilfe', STRAP); c.restore() }
root.Figuren = { hero, zombie, drawHelper, guardArc, hackMark, strap, kit: { part, fl, ln, blobs, fingers, text, ell, put, resOf, IRON }, newMotion, track, store, baked }
})(this)
