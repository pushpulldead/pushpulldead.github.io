// Push Pull Dead: der Raum, die Fallen und alles, was herumfliegt. Nutzt die Bausteine aus figuren.js.
(function (root) {
'use strict'
const { part, fl, ln, blobs, fingers, text, ell, put, resOf, IRON } = root.Figuren.kit
const INK = '#1b1412', TAU = Math.PI * 2, { sin, cos, PI } = Math
const box = (x, y, w, h) => `M${x},${y} L${x + w},${y} L${x + w},${y + h} L${x},${y + h}Z`
const round = (x, y, w, h, r) => `M${x + r},${y} L${x + w - r},${y} C${x + w},${y} ${x + w},${y} ${x + w},${y + r} L${x + w},${y + h - r} C${x + w},${y + h} ${x + w},${y + h} ${x + w - r},${y + h} L${x + r},${y + h} C${x},${y + h} ${x},${y + h} ${x},${y + h - r} L${x},${y + r} C${x},${y} ${x},${y} ${x + r},${y}Z`

// ---------- Raum ----------
// Wird einmal gemalt. W, H: Lauffläche, M: Rand ringsum. Oben sieht man die Wand von vorn, sonst verschneite Straße
function paintRoom(c, W, H, M) {
  const q = { c, w: s => s, rec: () => {}, dir: 1 }, draw = (...l) => l.flat(9).forEach(f => f(q)), P = (d, col, inner, w = 3) => draw(part(d, col, inner, w))
  let seed = 7; const R = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + seed / 2147483647 * (a - b) }, pick = l => l[Math.floor(R(l.length))]
  const move = (x, y, f, k = 1, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); f(); c.restore() }
  c.lineJoin = c.lineCap = 'round'
  const LX = W / 2, LY = H / 2

  // --- draußen: Schnee bei Nacht ---
  c.fillStyle = '#56679a'; c.fillRect(-M, -M, W + 2 * M, H + 2 * M)
  for (let i = 0; i < 260; i++) { c.fillStyle = pick(['#6577ab', '#4a5a8b', '#7789bb']); c.beginPath(); c.ellipse(R(W + M, -M), R(H + M, -M), R(60, 10), R(20, 5), 0, 0, TAU); c.fill() }
  for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(240,246,255,.6)'; c.fillRect(R(W + M, -M), R(H + M, -M), 2, 2) }
  const steps = (x, y, dx, dy) => { for (let i = 0; i < 14; i++) { const s = i % 2 ? 9 : -9, f = R(150); c.fillStyle = i % 5 ? '#3c4a78' : '#8e2230'; c.beginPath(); c.ellipse(x + dx * f + (dx ? 0 : R(70, -70)) + s, y + dy * f + (dy ? 0 : R(70, -70)), dx ? 9 : 5, dx ? 5 : 9, 0, 0, TAU); c.fill() } }
  steps(-40, LY, -1, 0); steps(W + 40, LY, 1, 0); steps(LX, H + 40, 0, 1)
  for (const [x, y] of [[-95, 120], [-100, 330], [-90, 700], [W + 95, 210], [W + 100, 640], [W + 92, 860], [190, H + 95], [460, H + 100], [1060, H + 98], [1350, H + 92]]) { // verschneite Büsche
    draw(blobs([[0, 0, 26], [-22, 9, 19], [22, 8, 20], [4, 18, 22]].map(([a, b, r]) => ell(x + a, y + b, r, r)), '#2f5a52')); draw(fl([[-3, -7, 20, 13], [-22, 2, 13, 8], [22, 1, 13, 8]].map(([a, b, r, s]) => ell(x + a, y + b, r, s)).join(' '), '#e6eefb')) }
  for (const [x, y, a] of [[-85, 870, .3], [W + 85, 60, 2], [700, H + 105, 1.2], [300, H + 112, -.4]]) move(x, y, () => { P(box(-4, -16, 8, 26), '#e3262e', [fl(box(-4, -16, 3, 26), '#a5141c')], 2.4); draw(ln('M0,10 L0,34', 3, '#c9a06b')) }, 1, a) // abgebrannte Raketen

  // --- Boden ---
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip()
  c.fillStyle = '#9dbfb1'; c.fillRect(0, 0, W, H)
  for (let x = 0; x < W; x += 75) for (let y = -50; y < H; y += 75) { c.fillStyle = pick(['rgba(255,255,255,.05)', 'rgba(20,50,50,.05)', 'rgba(20,50,50,.02)', 'rgba(255,255,255,.02)']); c.fillRect(x, y, 75, 75) }
  for (let i = 0; i < 5200; i++) { c.fillStyle = pick(['rgba(255,255,255,.28)', 'rgba(35,70,66,.28)', 'rgba(35,70,66,.2)', 'rgba(217,82,126,.16)']); const s = R(3, 1.2); c.fillRect(R(W), R(H), s, s) }
  draw(ln(Array.from({ length: 19 }, (_, i) => `M${(i + 1) * 75},0 L${(i + 1) * 75},${H}`).concat(Array.from({ length: 12 }, (_, i) => `M0,${25 + i * 75} L${W},${25 + i * 75}`)).join(' '), 2, 'rgba(27,40,40,.16)'), ln(Array.from({ length: 19 }, (_, i) => `M${(i + 1) * 75 + 2},0 L${(i + 1) * 75 + 2},${H}`).join(' '), 1, 'rgba(255,255,255,.14)'))

  // Hantelplattformen: Holz in der Mitte, Gummi an den Seiten, hinten liegt eine Langhantel
  for (const [x, y] of [[80, 95], [1200, 95], [80, 685], [1200, 685]]) {
    P(box(x, y, 220, 170), '#3a3e48', [fl(box(x, y, 220, 8), 'rgba(255,255,255,.12)'), ...Array.from({ length: 70 }, () => fl(ell(x + R(220), y + R(170), 1.4, 1.4), pick(['#555b68', '#2a2d35'])))], 4)
    const planks = []; for (let i = 0; i < 6; i++) { planks.push(fl(box(x + 50 + i * 20, y, 20, 170), pick(['#dba858', '#d39d4b', '#e2b468']))); for (let k = 0; k < 3; k++) { const a = x + 54 + i * 20 + R(12), b = y + R(150); planks.push(ln(`M${a},${b} C${a + 3},${b + 12} ${a - 2},${b + 20} ${a + 1},${b + 30}`, 1.3, 'rgba(122,74,30,.45)')) } }
    P(box(x + 50, y, 120, 170), '#d9a552', [...planks, ln([1, 2, 3, 4, 5].map(i => `M${x + 50 + i * 20},${y} L${x + 50 + i * 20},${y + 170}`).join(' '), 1.5, 'rgba(90,52,20,.5)')], 3)
    move(x + 110, y + 104, () => { c.globalAlpha = .5; text('PPD', 0, 14, 42, '#8a5a24')(q); c.globalAlpha = 1 })
    move(x + 110, y + 34, () => { c.fillStyle = 'rgba(27,20,18,.25)'; c.fillRect(-74, 4, 152, 12); draw(IRON.lang) }, .62)
  }
  // Kunstrasen für Sprints
  { const x = 350, y = 742, w = 800, h = 120, blades = []; for (let i = 0; i < 900; i++) { const a = x + R(w), b = y + R(h); blades.push(`M${a.toFixed(1)},${b.toFixed(1)} L${(a + R(3, -3)).toFixed(1)},${(b - R(7, 3)).toFixed(1)}`) }
    P(box(x, y, w, h), '#5f9d5a', [...Array.from({ length: 8 }, (_, i) => fl(box(x + i * 100, y, 50, h), 'rgba(255,255,255,.06)')), ln(blades.join(' '), 1.4, 'rgba(30,80,40,.45)'), ln(Array.from({ length: 7 }, (_, i) => `M${x + 100 + i * 100},${y + 8} L${x + 100 + i * 100},${y + 30} M${x + 100 + i * 100},${y + h - 30} L${x + 100 + i * 100},${y + h - 8}`).join(' '), 4, 'rgba(255,246,223,.65)'), ln(`M${x + 10},${y + h / 2} L${x + w - 10},${y + h / 2}`, 2, 'rgba(255,246,223,.3)')], 4)
    for (let i = 1; i < 8; i++) { c.globalAlpha = .6; text(String(i * 5), x + i * 100, y + 69, 24, '#fff6df')(q); c.globalAlpha = 1 } }
  // Dehnbereich mit Matten
  ;[[360, '#8b6fc0', '#6a519a'], [475, '#4f86c6', '#3a68a0'], [935, '#d9739a', '#ad5175'], [1050, '#e0a040', '#b37c28']].forEach(([x, a, b], i) => move(x + 50, 150, () => P(round(-46, -62, 92, 124, 8), a, [fl(box(-46, -62, 14, 124), b), ln('M-26,-44 L36,-44 M-26,-34 L36,-34', 2, b), ...(i === 1 ? [fl('M-20,10 C-6,-4 14,2 18,18 C26,34 4,44 -8,36 C-24,34 -30,20 -20,10Z', 'rgba(142,20,28,.55)')] : [])], 3), 1, [.03, -.05, .04, -.02][i]))
  // Kampfmatte mit Emblem in der Mitte
  { const x = 510, y = 285, w = 480, h = 380; P(box(x, y, w, h), '#4d8079', [fl(box(x, y, w, h), 'rgba(255,255,255,.03)'), ...[0, 1, 2, 3].flatMap(i => [0, 1, 2].map(j => (i + j) % 2 ? fl(box(x + i * 120, y + j * 126.7, 120, 126.7), 'rgba(15,50,50,.12)') : fl(box(x, y, 1, 1), 'transparent'))), ln([1, 2, 3].map(i => `M${x + i * 120},${y} L${x + i * 120},${y + h}`).concat([1, 2].map(j => `M${x},${y + j * 126.7} L${x + w},${y + j * 126.7}`)).join(' '), 2, 'rgba(15,45,45,.35)'), ln(box(x + 12, y + 12, w - 24, h - 24), 5, 'rgba(255,204,43,.55)')], 5)
    c.globalAlpha = .5; c.strokeStyle = '#fff6df'; c.lineWidth = 7; for (const r of [150, 98]) { c.beginPath(); c.arc(LX, LY, r, 0, TAU); c.stroke() }
    c.fillStyle = '#fff6df'; c.font = '38px Impact,Bangers,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    const arc = (s, from, flip) => { const wide = [...s].map(l => c.measureText(l).width + 5), sum = wide.reduce((a, b) => a + b); let a = from - (flip ? -1 : 1) * sum / 2 / 124; [...s].forEach((l, i) => { a += (flip ? -1 : 1) * wide[i] / 2 / 124; c.save(); c.translate(LX + cos(a) * 124, LY + sin(a) * 124); c.rotate(a + (flip ? -PI / 2 : PI / 2)); c.fillText(l, 0, 0); c.restore(); a += (flip ? -1 : 1) * wide[i] / 2 / 124 }) }
    arc('PUSH · PULL · DEAD', -PI / 2); arc('SEIT 0:00 UHR', PI / 2, true); c.textBaseline = 'alphabetic'
    move(LX, LY, () => { // Totenkopf mit Hantel zwischen den Zähnen
      c.fillStyle = '#fff6df'; c.fill(new Path2D('M0,-66 C40,-66 56,-38 50,-8 C48,6 38,10 36,22 L-36,22 C-38,10 -48,6 -50,-8 C-56,-38 -40,-66 0,-66Z M-26,44 L26,44 L20,62 L-20,62Z')); c.fillStyle = '#4d8079'; c.fill(new Path2D(ell(-20, -14, 13, 14) + ell(20, -14, 13, 14) + 'M0,0 L-7,12 L7,12Z')); c.fillStyle = '#fff6df'; c.fill(new Path2D(box(-62, 28, 124, 9) + box(-72, 14, 14, 37) + box(58, 14, 14, 37) + box(-82, 21, 8, 23) + box(74, 21, 8, 23))) })
    c.globalAlpha = 1 }

  // Was so herumliegt: Konfetti, Luftschlangen, Handtuch, Flaschen, alte Flecken
  for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(60,70,60,.07)'; c.beginPath(); c.ellipse(R(W), R(H), R(70, 20), R(30, 10), R(3), 0, TAU); c.fill() }
  for (let i = 0; i < 300; i++) { const near = i < 170, x = near ? LX + (R() + R() - 1) * 330 : R(W), y = near ? R() * R() * 260 : R(H); c.save(); c.translate(x, y); c.rotate(R(3)); c.globalAlpha = .85; c.fillStyle = pick(['#e3262e', '#ffcc2b', '#2f6fde', '#d9527e', '#fff6df', '#1fa37a']); c.fillRect(-3, -1.6, R(8, 4), R(4, 2.4)); c.restore() }
  for (const [x, y, col, a] of [[610, 60, '#d9527e', .2], [905, 75, '#2f6fde', 2.6], [330, 560, '#ffcc2b', 1], [1120, 420, '#1fa37a', 2]]) move(x, y, () => draw(ln('M-40,0 C-34,-16 -22,-16 -20,0 C-18,16 -6,16 -4,0 C-2,-16 10,-16 12,0 C14,14 26,14 30,-2', 7), ln('M-40,0 C-34,-16 -22,-16 -20,0 C-18,16 -6,16 -4,0 C-2,-16 10,-16 12,0 C14,14 26,14 30,-2', 3.4, col)), .8, a)
  move(400, 420, () => P('M-26,-16 C-10,-22 14,-12 28,-18 C30,-4 24,6 28,18 C10,22 -10,14 -26,20 C-30,8 -22,-4 -26,-16Z', '#eef3f6', [fl('M-32,8 C-10,4 10,12 32,6 L32,13 C10,19 -10,11 -32,15Z', '#2f6fde'), ln('M-16,-12 C-10,-4 -14,4 -12,12', 2, '#b9c4cc')], 2.6), 1, .3)
  for (const [x, y, a, col] of [[1145, 560, 1, '#2f6fde'], [430, 640, -.6, '#e3262e'], [1085, 300, 2.3, '#1fa37a']]) move(x, y, () => { P(round(-17, -7, 28, 14, 4), col, [fl(box(-17, -7, 28, 5), 'rgba(255,255,255,.35)'), fl(box(-6, -7, 8, 14), '#fff')], 2.4); P(box(11, -4, 7, 8), '#23262d', [], 2.4) }, 1, a)
  for (const [x, y, a] of [[330, 300, .5], [1175, 690, -.4], [690, 705, .1]]) move(x, y, () => { c.fillStyle = 'rgba(27,20,18,.22)'; c.fillRect(-36, 6, 74, 14); draw(IRON.kurz) }, .42, a)
  move(1180, 330, () => { P('M-19,-24 L19,-24 L23,26 L-23,26Z', '#ffcc2b', [fl('M-24,-26 L-12,-26 L-15,28 L-26,28Z', '#d99a10'), fl('M1,-12 L15,12 L-13,12Z', INK), fl('M1,-5 L9,9 L-7,9Z', '#ffcc2b'), ln('M1,-1 L1,3', 2.4)], 2.8) }, .9, .12)
  // Lampenlicht und Schatten an den Wänden
  for (const [x, y] of [[375, 240], [1125, 240], [750, 475], [375, 720], [1125, 720]]) { const g = c.createRadialGradient(x, y, 20, x, y, 330); g.addColorStop(0, 'rgba(255,250,220,.15)'); g.addColorStop(1, 'rgba(255,250,220,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H) }
  for (const [x0, y0, x1, y1] of [[0, 0, 0, 90], [0, 0, 60, 0], [W, 0, W - 60, 0], [0, H, 0, H - 50]]) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(25,20,45,.38)'); g.addColorStop(1, 'rgba(25,20,45,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H) }
  c.restore()

  // --- Mauern links, rechts, unten: von oben gesehen, mit Schnee drauf ---
  const wall = (x, y, w, h) => P(box(x, y, w, h), '#6e2a33', [fl(w > h ? box(x, y, w, 9) : box(x, y, 9, h), '#8f3d46'), fl(w > h ? box(x, y + h - 9, w, 9) : box(x + (x < 0 ? 0 : w - 9), y, 9, h), '#e6eefb')], 4)
  const glass = (x, y, w, h) => P(box(x, y, w, h), '#8fc2d8', [fl(box(x, y, w, h / 2), 'rgba(255,255,255,.35)')], 3)
  for (const x of [-34, W]) { wall(x, -20, 34, LY - 80); wall(x, LY + 100, 34, H - LY - 66); for (const y of [110, 250, 640, 790]) glass(x + 9, y, 16, 80) }
  wall(-34, H, LX - 66, 34); wall(LX + 100, H, LX - 66, 34); for (const x of [120, 330, 540, 900, 1110, 1310]) glass(x, H + 9, 100, 16)
  // Türen sind aufgebrochen, davor liegt eine Fußmatte
  const mat = (x, y, w, h, s, a) => move(x, y, () => { P(round(-w / 2, -h / 2, w, h, 5), '#5c4a3a', [ln(Array.from({ length: 15 }, (_, i) => `M${-w / 2 + i * 13},${-h / 2} L${-w / 2 + i * 13 - 6},${h / 2}`).join(' '), 1.6, 'rgba(0,0,0,.25)')], 3); text(s, 0, 8, 22, '#ffcc2b')(q) }, 1, a)
  c.fillStyle = '#3b3346'; for (const [x, y, w, h] of [[-34, LY - 100, 34, 200], [W, LY - 100, 34, 200], [LX - 100, H, 200, 34]]) c.fillRect(x, y, w, h)
  mat(20, LY, 150, 34, 'WILLKOMMEN', -PI / 2); mat(W - 20, LY, 150, 34, 'WILLKOMMEN', PI / 2); mat(LX, H - 20, 150, 34, 'TSCHÜSS', 0)
  const leaf = (x, y, a) => move(x, y, () => { P(box(0, -5, 84, 10), '#9fb6c4', [fl(box(0, -5, 84, 4), '#d3e4ee')], 3); draw(ln('M50,-5 L56,5 M56,-5 L62,2 M66,5 L72,-4', 2, '#fff')) }, 1, a)
  leaf(-20, LY - 98, 2.5); leaf(-20, LY + 98, 3.9); leaf(W + 20, LY - 98, .6); leaf(W + 20, LY + 98, -.7); leaf(LX - 98, H + 20, 2.3); leaf(LX + 98, H + 20, .8)

  // --- Rückwand von vorn ---
  c.save(); c.beginPath(); c.rect(-34, -M, W + 68, M); c.clip()
  c.fillStyle = '#7c3039'; c.fillRect(-34, -M, W + 68, M)
  for (let y = -M, n = 0; y < 0; y += 15, n++) for (let x = -50 + n % 2 * 19; x < W + 40; x += 38) { c.fillStyle = pick(['#7c3039', '#85353f', '#732b34', '#8a3b44']); c.fillRect(x + 1.5, y + 1.5, 35, 12) }
  c.fillStyle = '#4f1d26'; c.fillRect(-34, -14, W + 68, 14); c.fillStyle = '#ffcc2b'; c.fillRect(-34, -17, W + 68, 4)
  c.restore(); draw(ln(`M-34,0 L${W + 34},0`, 5)); draw(ln(`M-34,-${M} L-34,0 M${W + 34},-${M} L${W + 34},0`, 5))
  // Spiegel
  for (const [x, w] of [[28, 265], [352, 265], [884, 265], [1208, 265]]) P(box(x, -126, w, 92), '#a9cfdc', [fl(box(x, -62, w, 30), '#86aebb'), fl(`M${x + 30},-30 L${x + 76},-130 L${x + 112},-130 L${x + 66},-30Z M${x + 82},-30 L${x + 128},-130 L${x + 138},-130 L${x + 92},-30Z`, 'rgba(255,255,255,.5)'), ...(x === 884 ? [ln(`M${x + 200},-90 L${x + 176},-120 M${x + 200},-90 L${x + 236},-112 M${x + 200},-90 L${x + 190},-50 M${x + 200},-90 L${x + 240},-72 M${x + 186},-106 L${x + 214},-98 L${x + 218},-80 L${x + 196},-72`, 2, '#fff')] : []), ...(x === 352 ? [fl(`M${x + 190},-100 C${x + 204},-112 ${x + 222},-100 ${x + 214},-84 C${x + 216},-60 ${x + 206},-52 ${x + 204},-70 C${x + 196},-50 ${x + 190},-60 ${x + 194},-78 C${x + 182},-84 ${x + 182},-94 ${x + 190},-100Z`, 'rgba(165,20,28,.7)')] : [])], 4)
  const poster = (x, y, w, h, bg, lines, a) => move(x, y, () => { P(box(-w / 2, -h / 2, w, h), bg, [fl(box(-w / 2, -h / 2, w, 5), 'rgba(255,255,255,.3)')], 3); lines.forEach(([s, yy, size, col]) => text(s, 0, yy, size, col)(q)); draw(fl(box(-7, -h / 2 - 5, 14, 9), 'rgba(255,246,223,.8)')) }, 1, a)
  poster(322, -84, 50, 66, '#ffcc2b', [['NO PAIN', -12, 13, INK], ['NO', 4, 13, INK], ['BRAIN', 24, 17, '#e3262e']], -.05)
  poster(1178, -84, 50, 66, '#2f6fde', [['HANDTUCH', -14, 10, '#fff'], ['ODER', 0, 10, '#ffcc2b'], ['HIRN', 22, 20, '#fff']], .05)
  // Eingang mit Leuchtschrift und Girlande
  P(box(LX - 104, -112, 208, 112), '#1f1a28', [fl(box(LX - 104, -112, 208, 26), '#15111c'), fl(`M${LX - 60},0 L${LX - 40},-86 L${LX + 40},-86 L${LX + 60},0Z`, '#2c2438'), fl(ell(LX, -4, 90, 16), 'rgba(147,182,90,.25)')], 6)
  for (const s of [-1, 1]) move(LX + s * 104, 0, () => { P(`M0,-108 L${s * 46},-98 L${s * 46},10 L0,0Z`, '#9fb6c4', [fl(`M${s * 8},-96 L${s * 38},-89 L${s * 38},-8 L${s * 8},-12Z`, '#2c2438'), ln(`M${s * 12},-80 L${s * 30},-50 L${s * 16},-30 M${s * 24},-60 L${s * 36},-66`, 2, '#d3e4ee')], 4) })
  P(round(LX - 92, -M + 3, 184, 34, 8), '#15111c', [], 4); c.save(); c.shadowColor = '#ff3a4a'; c.shadowBlur = 16; text('EINGANG', LX, -M + 29, 26, '#ff8f8f')(q); c.restore()
  for (const [x0, x1] of [[20, 640], [860, 1480]]) { const n = 16; draw(ln(`M${x0},-146 ${Array.from({ length: 4 }, (_, i) => { const a = x0 + (x1 - x0) * i / 4, b = (x1 - x0) / 4; return `C${a + b * .3},-128 ${a + b * .7},-128 ${a + b},-146` }).join(' ')}`, 2.4, '#3b2b20')); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = x0 + (x1 - x0) * u, y = -146 + sin((u * 4 % 1) * PI) * 13; P(`M${x - 8},${y} L${x + 8},${y} L${x},${y + 17}Z`, ['#e3262e', '#ffcc2b', '#2f6fde', '#1fa37a', '#d9527e'][i % 5], [], 2.2) } }
  P(ell(LX - 176, -92, 22, 22), '#fff6df', [ln(`M${LX - 176},-92 L${LX - 176},-108 M${LX - 176},-92 L${LX - 175},-104`, 3), fl([0, 1, 2, 3].map(i => ell(LX - 176 + sin(i * PI / 2) * 17, -92 - cos(i * PI / 2) * 17, 1.8, 1.8)).join(' '), INK)], 4)

  // --- Geräte vor der Rückwand, Füße bei y 16 ---
  const under = (x, w) => { c.fillStyle = 'rgba(27,20,18,.3)'; c.beginPath(); c.ellipse(x, 17, w, 8, 0, 0, TAU); c.fill() }
  const tube = (d, col = '#3b3f48', w = 8) => draw(ln(d, w + 5), ln(d, w, col), ln(d, w * .25, 'rgba(255,255,255,.35)'))
  // Kurzhantelregal
  under(150, 130); tube('M36,16 L48,-62 M264,16 L252,-62'); for (const [y, n, k] of [[-46, 8, .36], [-16, 7, .42], [14, 6, .48]]) { P(box(34, y, 232, 9), '#565c69', [fl(box(34, y, 232, 3), '#8a909c')], 3); for (let i = 0; i < n; i++) move(52 + (i + .5) * 196 / n, y - 9, () => draw(IRON.kurz), k * .72, PI / 2 * .0) }
  // Kniebeugenständer mit Langhantel
  under(470, 92); tube('M400,16 L400,-112 M540,16 L540,-112 M400,-108 L540,-108', '#e3262e', 9); tube('M386,15 L426,15 M514,15 L554,15', '#e3262e', 8); move(470, -58, () => draw(IRON.lang), .74); tube('M400,-46 L410,-46 M540,-46 L530,-46', '#c9ccd4', 5)
  // Laufband von vorn
  under(600, 40); P(box(572, -2, 56, 20), '#2b2e36', [fl(box(572, -2, 56, 6), '#565c69')]); tube('M578,0 L578,-56 M622,0 L622,-56', '#8a909c', 6); P(round(568, -78, 64, 30, 6), '#23262d', [fl(box(576, -71, 48, 15), '#1fa37a'), ln('M580,-60 L588,-66 L596,-60 L604,-68 L616,-62', 2, '#d6f5e6')])
  // Kabelturm
  under(960, 76); tube('M892,16 L892,-116 M1028,16 L1028,-116 M892,-114 L1028,-114', '#565c69', 9); for (const x of [892, 1028]) { const s = x < 960 ? 1 : -1; P(box(x + (s > 0 ? 8 : -36), -70, 28, 84), '#23262d', Array.from({ length: 9 }, (_, i) => fl(box(x + (s > 0 ? 10 : -34), -67 + i * 9, 24, 6.5), i < 3 ? '#8a909c' : '#565c69')), 3); draw(ln(`M${x + s * 22},-70 L${x + s * 22},-106 L${x + s * 46},-92`, 2.6)); tube(`M${x + s * 38},-84 L${x + s * 56},-94`, '#ffcc2b', 5) }
  // Flachbank mit Langhantel
  under(1120, 78); tube('M1064,16 L1064,-52 M1176,16 L1176,-52', '#3b3f48', 7); move(1120, -50, () => draw(IRON.lang), .6); P(round(1090, -30, 60, 20, 6), '#a5141c', [fl(box(1090, -30, 60, 7), '#e3262e')]); tube('M1100,-8 L1096,14 M1140,-8 L1144,14', '#3b3f48', 6)
  // Shake-Automat
  under(1262, 42); P(round(1222, -108, 80, 124, 6), '#2f6fde', [fl(box(1222, -108, 15, 124), '#1d489c'), fl(box(1240, -84, 42, 64), '#cfe6f2'), ...[0, 1, 2].flatMap(j => [0, 1, 2].map(i => fl(box(1244 + i * 13, -80 + j * 21, 8, 14), ['#e3262e', '#ffcc2b', '#1fa37a', '#8a5a34'][(i + j) % 4]))), ln('M1240,-62 L1282,-62 M1240,-41 L1282,-41', 2, '#7ea6bd'), fl(box(1240, -10, 42, 15), '#15213f'), fl(box(1287, -70, 9, 16), '#15213f'), fl('M1244,-20 L1264,-84 L1272,-84 L1252,-20Z', 'rgba(255,255,255,.35)')], 4); text('WHEY', 1264, -90, 15, '#fff')(q)
  // Scheibenbaum und Kettlebells
  under(1385, 84); tube('M1385,16 L1385,-92 M1352,16 L1418,16', '#3b3f48', 8); for (const [x, y, r, col, hi] of [[1358, -66, 22, '#2f6fde', '#7ba6f2'], [1412, -66, 22, '#ffcc2b', '#ffe38a'], [1356, -20, 28, '#e3262e', '#ff6a5f'], [1414, -20, 28, '#e3262e', '#ff6a5f']]) P(ell(x, y, r, r), col, [fl(ell(x - r * .25, y - r * .3, r * .55, r * .4), hi, .6), ln(ell(x, y, r * .68, r * .68), 2, 'rgba(27,20,18,.35)'), fl(ell(x, y, 5, 5), '#c9ccd4')], 3.4)
  for (const [x, k] of [[1448, .5], [1474, .42]]) move(x, 16, () => draw(BELL), k)
  // Medizinbälle unter der Uhr
  under(330, 24); for (const [x, y, col] of [[318, 2, '#d9527e'], [344, 2, '#1fa37a'], [331, -18, '#f08a1d']]) P(ell(x, y, 14, 14), col, [fl(ell(x - 4, y - 5, 6, 4), 'rgba(255,255,255,.4)'), ln(`M${x - 14},${y} C${x - 5},${y + 6} ${x + 5},${y + 6} ${x + 14},${y}`, 2, 'rgba(27,20,18,.4)')])
}

// ---------- Kleinkram ----------
const BELL = [part('M-22,-40 C-26,-72 26,-72 22,-40 L12,-38 C14,-56 -14,-56 -12,-38Z', '#565c69', [fl('M-26,-70 L-10,-70 L-14,-36 L-26,-36Z', '#33363d')]), part(ell(0, -22, 27, 25), '#3b3f48', [fl(ell(-14, -18, 20, 26), '#23262d'), fl(ell(8, -34, 9, 5), '#8a909c'), fl('M-16,-30 L16,-30 L16,-16 L-16,-16Z', '#ffcc2b'), text('KG', 0, -18, 13, INK)])]
const DISC = [part(ell(0, 0, 38, 38), '#e3262e', [fl('M-40,10 C-20,40 20,40 40,6 L40,44 L-40,44Z', '#a5141c'), fl('M-30,-16 C-20,-34 10,-36 20,-28 C4,-28 -18,-22 -30,-16Z', '#ff8f86'), ln(ell(0, 0, 27, 27), 3, '#a5141c'), text('20', 0, -14, 15, '#fff'), text('KG', 0, 26, 12, '#fff')]), part(ell(0, 0, 9, 9), '#c9ccd4', [fl(ell(0, 0, 4, 4), INK)], 3.5)]
const BAR = [part(round(-24, -11, 48, 22, 5), '#8a5a34', [fl('M-26,2 L26,2 L26,14 L-26,14Z', '#5f3a1e'), fl('M-20,-8 L16,-8 L16,-5 L-20,-5Z', '#b98352')]), part('M-28,-12 L4,-12 L9,-6 L4,0 L9,6 L4,12 L-28,12 L-23,6 L-28,0 L-23,-6Z', '#ffcc2b', [fl('M-30,3 L10,3 L10,14 L-30,14Z', '#d99a10'), text('PRO', -10, 5, 13, '#e3262e')], 3.5)]
const PCS = [
  [part('M-12,26 L12,26 L16,44 L-16,44Z', '#565c69'), part(round(-44, -36, 88, 64, 6), '#23262d', [fl(box(-37, -29, 74, 48), '#2f6fde'), fl('M-37,-29 L-10,-29 L-30,19 L-37,19Z', 'rgba(255,255,255,.2)'), text(':(', -14, 4, 30, '#fff'), ln('M6,-12 L28,-12 M6,-3 L28,-3 M6,6 L20,6', 3, '#cfe0ff'), fl(ell(38, 24, 2, 2), '#5df0a8')])],
  [part(round(-28, -44, 56, 88, 6), '#33363d', [fl(box(-28, -44, 15, 88), '#1b1e25'), fl(box(-8, -36, 30, 9), '#565c69'), fl(box(-8, -23, 30, 5), '#565c69'), ln(ell(6, 14, 14, 14), 5, '#d9527e'), ln(ell(6, 14, 7, 7), 3, '#5df0a8'), fl(ell(18, -10, 3, 3), '#e3262e')])],
  [part(round(-52, -18, 104, 38, 6), '#3b3f48', [fl(box(-52, 10, 104, 12), '#23262d'), fl([0, 1, 2].flatMap(j => Array.from({ length: 9 }, (_, i) => box(-46 + i * 10.4 + j * 1.5, -13 + j * 8.5, 7.6, 6))).join(' '), '#c9ccd4'), fl(box(-20, 12.5, 40, 5), '#c9ccd4'), fl(box(-46, -13, 7.6, 6) + box(38, -13, 7.6, 6), '#e3262e')])],
  [part('M-44,8 L44,8 L54,28 L-54,28Z', '#8a909c', [fl('M-36,11 L36,11 L40,20 L-40,20Z', '#33363d')]), part(round(-42, -44, 84, 54, 5), '#8a909c', [fl(box(-36, -38, 72, 42), '#15181f'), text('GAME', 0, -18, 17, '#e3262e'), text('OVER', 0, -1, 17, '#e3262e')])],
]
const SPIT = [blobs([ell(0, 0, 14, 12), ell(-15, 3, 7, 6), ell(-25, 5, 4, 4)], '#a9753f'), fl(ell(4, -4, 5, 3), '#dcb07c'), fl(ell(-4, 5, 7, 3), '#7d5127')]
const small = (c, key, list, k) => { c.save(); c.scale(k, k); put(c, resOf(c), key, list); c.restore() }

// ---------- Fallen, in halben Bildpunkten gezeichnet ----------
const U = .5
const DECK = [part(round(-122, -76, 244, 152, 12), '#565c69', [fl('M-124,46 L124,46 L124,80 L-124,80Z', '#33363d'), fl('M-118,-72 L118,-72 L118,-64 L-118,-64Z', '#8a909c')]), part(box(-112, -54, 224, 108), '#23262d')]
const CONSOLE = [ln('M-96,0 L-96,-92 M96,0 L96,-92', 15), ln('M-96,0 L-96,-92 M96,0 L96,-92', 8, '#8a909c'), ln('M-96,-60 L-60,-44 M96,-60 L60,-44', 13), ln('M-96,-60 L-60,-44 M96,-60 L60,-44', 7, '#e3262e'), part(round(-76, -128, 152, 56, 10), '#33363d', [fl('M-80,-132 L-56,-132 L-56,-68 L-80,-68Z', '#1b1e25'), fl(box(-50, -118, 74, 36), '#0f2b22'), text('99 KM/H', -13, -93, 20, '#5df0a8'), fl(ell(50, -100, 13, 13), '#e3262e'), fl(ell(46, -105, 5, 4), '#ff8f86')]), q => q.rec('M-110,-136 L110,6')]
const TARGET = [q => { q.rec(ell(0, 0, 166, 166)); const c = q.c; c.save(); for (const [w, col] of [[22, INK], [15, '#ffcc2b']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, 152, 0, TAU); c.stroke() } c.setLineDash([24, 24]); c.lineCap = 'butt'; c.lineWidth = 15; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, 152, 0, TAU); c.stroke(); c.restore() }, fl('M-12,-70 L12,-70 L12,-12 L70,-12 L70,12 L12,12 L12,70 L-12,70 L-12,12 L-70,12 L-70,-12 L-12,-12Z', '#e3262e', .45), text('ACHTUNG', 0, 118, 30, '#ffcc2b')]
const BLASTER = [ln('M-44,-104 C-44,-128 44,-128 44,-104', 17), ln('M-44,-104 C-44,-128 44,-128 44,-104', 9, '#8a909c'), part(round(-76, -100, 152, 98, 12), '#d9527e', [fl('M-80,-30 L80,-30 L80,4 L-80,4Z', '#a02f57'), fl('M-70,-96 L70,-96 L70,-90 L-70,-90Z', '#ff9dbd'), fl(box(-26, -90, 52, 24), '#1b1e25'), ln('M-22,-8 L22,-8', 3, '#6e1838'), fl([-16, 0, 16].map(x => ell(x, -18, 5, 5)).join(' '), '#ffcc2b')]), ln('M62,-100 L92,-150', 6), ln('M62,-100 L92,-150', 2.5, '#c9ccd4'), part(ell(94, -153, 5, 5), '#e3262e', [], 3)]
const CONE = [part(ell(0, 0, 29, 29), '#33363d', [ln(ell(0, 0, 21, 21), 3, '#565c69'), fl(ell(-6, -8, 10, 6), '#6b6f78')], 4), part(ell(0, 0, 10, 10), '#ffcc2b', [fl(ell(-3, -3, 3, 3), '#fff')], 3)]
const TOWER = [part(round(-24, -6, 48, 16, 5), '#33363d'), part(round(-19, -122, 38, 120, 7), '#565c69', [fl('M-22,-124 L-10,-124 L-10,2 L-22,2Z', '#33363d'), fl(box(-7, -106, 20, 92), '#1b1e25'), ...Array.from({ length: 8 }, (_, i) => fl(box(-5, -54 + i * 5.2, 16, 3.6), i ? '#8a909c' : '#ffcc2b')), ln('M3,-106 L3,-54', 2, '#c9ccd4')]), part(ell(0, -126, 12, 12), '#e3262e', [fl(ell(0, -126, 4, 4), INK)])]
const BOWL = [part('M-40,-40 C-38,-8 -26,0 0,0 C26,0 38,-8 40,-40Z', '#8a909c', [fl('M-44,-44 L-20,-44 C-22,-16 -14,-4 -4,4 L-44,4Z', '#565c69'), fl(box(-24, -30, 48, 18), '#fff6df'), text('CHALK', 0, -16, 15, INK)]), blobs([ell(-20, -44, 16, 11), ell(0, -50, 20, 14), ell(21, -44, 15, 11)], '#fff'), fl(ell(-8, -42, 26, 5) + ell(18, -40, 14, 4), '#d5dde6'), part('M2,-66 L22,-72 L30,-58 L10,-52Z', '#fff', [fl('M0,-58 L30,-64 L32,-50 L8,-48Z', '#cdd6e0')], 3.5)]

// Was von einer Falle am Boden liegt; Blässe heißt: lädt noch
function trapFloor(c, t, T) {
  c.save(); c.translate(t.x, t.y); if (t.on <= 0 && t.cd > .4) c.globalAlpha = .5
  c.save(); c.scale(U, U); const res = resOf(c)
  if (t.type === 'band') {
    put(c, res, 'band', DECK); c.save(); c.beginPath(); c.rect(-110, -52, 220, 104); c.clip(); c.lineWidth = 6; c.strokeStyle = '#4a4f5b'; c.beginPath()
    for (let i = 0; i < 9; i++) { const x = -130 + (i * 28 + T * 330) % 252; c.moveTo(x, -52); c.lineTo(x + 12, 0); c.lineTo(x, 52) } c.stroke(); c.fillStyle = '#ffcc2b'; c.fillRect(-110, -52, 220, 6); c.fillRect(-110, 46, 220, 6); c.restore()
  }
  if (t.type === 'fall') { put(c, res, 'ziel', TARGET); const k = t.on > 0 ? 1 - t.on : .35; c.fillStyle = 'rgba(27,20,18,.4)'; c.beginPath(); c.ellipse(0, 0, 150 * k, 60 * k, 0, 0, TAU); c.fill() }
  if (t.type === 'box') {
    c.fillStyle = 'rgba(27,20,18,.28)'; c.beginPath(); c.ellipse(0, 0, 92, 20, 0, 0, TAU); c.fill()
    if (t.on > 0) for (const k of [0, .33, .66]) { const q = (T * 1.5 + k) % 1; c.globalAlpha = 1 - q; c.lineWidth = 16 * (1 - q) + 4; c.strokeStyle = ['#ffcc2b', '#d9527e', '#2f6fde'][k * 3 | 0]; c.beginPath(); c.ellipse(0, 0, 60 + q * 280, 60 + q * 280, 0, 0, TAU); c.stroke() }
  }
  if (t.type === 'seil') { c.fillStyle = 'rgba(27,20,18,.28)'; for (const x of [-t.r * 2, t.r * 2]) { c.beginPath(); c.ellipse(x, 4, 36, 12, 0, 0, TAU); c.fill() } c.fillRect(-t.r * 2, 2, t.r * 4, 5) }
  if (t.type === 'magnesia') { c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(sin(i * 2.4) * (30 + i * 9), cos(i * 2.4) * (16 + i * 5), 16, 7, i, 0, TAU); c.fill() } c.fillStyle = 'rgba(27,20,18,.28)'; c.beginPath(); c.ellipse(0, 0, 46, 13, 0, 0, TAU); c.fill() }
  c.restore(); c.restore()
}
// Wo die Falle beim Sortieren steht: das Display des Laufbands hinten, die Wolke vorn
const trapY = t => t.y + (t.type === 'magnesia' ? t.r : t.type === 'band' ? -32 : 0)
// Was hochsteht und sich mit den Figuren überdecken kann
function trapTall(c, t, T) {
  const load = t.on <= 0 && t.cd > .4; c.save(); if (load) c.globalAlpha = .55; c.scale(U, U); const res = resOf(c)
  if (t.type === 'band') { c.translate(0, -60); put(c, res, 'display', CONSOLE) }
  if (t.type === 'fall') { // hängt an der Kette, fällt, liegt kurz da
    const down = t.on <= 0 && t.cd > 6.5, y = t.on > 0 ? -400 * Math.min(1, t.on * 2) : down ? 0 : -400, sway = down || t.on > 0 ? 0 : sin(T * 1.6 + t.x) * .05; c.translate(0, y - 44); c.rotate(sway)
    if (!down) { c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 60, 0); c.lineTo(0, -120); } c.lineTo(0, -700); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#c9ccd4'; c.setLineDash([11, 7]); c.stroke(); c.setLineDash([]) }
    put(c, res, 'lang', IRON.lang)
  }
  if (t.type === 'box') {
    const on = t.on > 0, j = on ? Math.abs(sin(T * 14)) : 0; c.rotate(on ? sin(T * 28) * .03 : 0); c.translate(0, -j * 10); put(c, res, 'blaster', BLASTER)
    for (const x of [-46, 46]) { c.save(); c.translate(x, -46); const k = 1 + j * .2; c.scale(k, k); put(c, res * 1.2, 'lautsprecher', CONE); c.restore() }
    for (let i = 0; i < 7; i++) { const h = on ? 4 + Math.abs(sin(T * (9 + i * 2.3) + i)) * 15 : 3; c.fillStyle = h > 14 ? '#e3262e' : h > 9 ? '#ffcc2b' : '#5df0a8'; c.fillRect(-22 + i * 6.4, -68 - h, 4.6, h) }
    if (on) { c.font = '52px serif'; c.textAlign = 'center'; for (let i = 0; i < 4; i++) { const u = (T * .8 + i / 4) % 1, x = sin(i * 2 + T * 3) * 30 + (i % 2 ? 70 : -70), y = -120 - u * 130; c.globalAlpha = 1 - u; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText('♪♫'[i % 2], x, y); c.fillStyle = ['#ffcc2b', '#d9527e', '#5df0a8', '#7ba6f2'][i]; c.fillText('♪♫'[i % 2], x, y) } }
  }
  if (t.type === 'seil') {
    const r = t.r * 2, w = sin(T * 22) * 2.4, rope = `M${-r},-30 C${-r / 3},${(-26 + w).toFixed(1)} ${r / 3},${(-26 - w).toFixed(1)} ${r},-30`, line = new Path2D(rope)
    for (const [b, col] of [[12, INK], [6, '#ffcc2b'], [1.8, '#fff2b8']]) { c.lineWidth = b; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(line) }
    for (const s of [-1, 1]) { c.save(); c.translate(s * r, 0); c.scale(s, 1); put(c, res, 'turm', TOWER); c.restore() }
  }
  if (t.type === 'magnesia') {
    if (t.on <= 0) put(c, res, 'kreide', BOWL)
    else { // eine Wolke ohne Nähte: alle Ballen in einem Pfad
      const r = t.r * 2, puff = (k, dx, dy, a) => { const P = new Path2D(); for (let i = 0; i < 11; i++) { const q = i * 2.4 + T * .35, d = i ? r * .6 : 0, x = cos(q) * d + dx, y = -30 + sin(q) * d * .78 + dy, s = r * (.38 + .05 * sin(T * 2 + i * 1.7)) * k; P.moveTo(x + s, y); P.arc(x, y, s, 0, TAU) } c.fillStyle = a; c.fill(P) }
      puff(1.1, 0, 10, 'rgba(160,175,195,.4)'); puff(1, 0, 0, 'rgba(240,245,250,.6)'); puff(.7, -14, -24, 'rgba(255,255,255,.45)')
    }
  }
  c.restore()
}
root.Gym = { paintRoom, trapFloor, trapTall, trapY, kettlebell: c => small(c, 'kettlebell', BELL, .46), plate: c => small(c, 'scheibe', DISC, .5), riegel: c => small(c, 'riegel', BAR, .48), spucke: c => small(c, 'spucke', SPIT, .55), computer: (c, n) => small(c, 'pc' + n, PCS[n], .5) }
})(this)
