// Push Pull Dead: das Bild zum Teilen nach einer Nacht, 1080 x 1350
(function (root) {
'use strict'
const { hero, zombie } = root.Figuren, INK = '#1b1412', TAU = Math.PI * 2, BIG = 'Bangers,Impact,sans-serif', TEXT = '"Barlow Semi Condensed",system-ui,sans-serif'
// d: { who, name, passiv, stats, win, title, wave, waves, kills, time, nights, rec, crazy: [Namen], quote }
function paint(c, d) {
  const word = (s, x, y, size, col, o = {}) => { // passt sich in die Breite o.max ein
    c.save(); c.translate(x, y); if (o.turn) c.rotate(o.turn); c.textAlign = o.align || 'center'; c.lineJoin = 'round'
    const font = n => { c.font = `${o.font ? '700 ' : ''}${n}px ${o.font || BIG}` }; font(size); const w = c.measureText(s).width; if (o.max && w > o.max) font(size * o.max / w)
    if (o.edge) { c.lineWidth = o.edge; c.strokeStyle = INK; c.strokeText(s, 0, 0) } c.fillStyle = col; c.fillText(s, 0, 0); c.restore()
  }
  const box = (x, y, w, h, r, col, line = 9) => { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = line; c.strokeStyle = INK; c.stroke() }
  const at = (x, y, k, f) => { c.save(); c.translate(x, y); c.scale(k, k); f(); c.restore() }

  // Himmel: Sonnenaufgang beim Sieg, sonst bleibt es Nacht
  const [sky, ray, sun] = d.win ? ['#e0782c', '#ffb640', '#ffd873'] : ['#2f1b45', '#4a2c68', '#e8a33a']
  c.fillStyle = sky; c.fillRect(0, 0, 1080, 1350); c.fillStyle = ray
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.beginPath(); c.moveTo(540, 660); c.arc(540, 660, 1100, a, a + TAU / 32); c.fill() }
  c.fillStyle = sun; c.beginPath(); c.arc(540, 660, 330, 0, TAU); c.fill()
  for (let i = 0; i < 90; i++) { const x = i * 373 % 1080, y = i * 617 % 1020; c.save(); c.translate(x, y); c.rotate(i); c.fillStyle = ['#e3262e', '#ffcc2b', '#2f6fde', '#d9527e', '#fff6df', '#1fa37a'][i % 6]; c.fillRect(-8, -4, 16, 8); c.restore() }
  c.fillStyle = '#5f978f'; c.fillRect(0, 960, 1080, 390); c.fillStyle = INK; c.fillRect(0, 955, 1080, 9)

  // Die Horde dahinter, beim Sieg sucht sie das Weite
  const z = (type, id, x, y, k, dir) => at(x, y, k, () => zombie(c, { type, id, dir: d.win ? -dir : dir, x: 0, y: 0, wind: 0, stun: 0, flash: 0, r: 15, rest: 0 }, .3))
  z('rentner', .1, 90, 950, 3.1, 1); z('influ', .4, 985, 950, 3.1, -1); z('bulk', .5, 250, 985, 2.9, 1); z('curl', .3, 850, 985, 3.2, -1); z('schlurf', .001, 120, 1040, 4, 1); z('cardio', .3, 965, 1040, 4, -1)
  const wide = d.stats.arms + d.stats.back > 6 || d.stats.bar > 4 || d.stats.crazy.includes('ego')
  at(d.win || wide ? 540 : 470, 1045, wide ? 6 : 6.7, () => hero(c, d.stats, { who: d.who, face: 1.25, t: .3, flex: d.win, dead: !d.win, tough: 0 }))

  word('PUSH PULL DEAD', 540, 82, 62, '#e3262e', { edge: 14 })
  word(d.title, 540, 205, 128, '#ffcc2b', { edge: 22, turn: -.03, max: 980 })
  if (d.rec) at(905, 330, 1, () => { c.rotate(.16); box(-135, -44, 270, 84, 16, '#e3262e', 7); word('NEUER REKORD!', 0, 15, 42, '#fff', { max: 240 }) })
  if (d.quote) { box(45, 262, 400, 138, 20, '#fff', 7); c.beginPath(); c.moveTo(120, 396); c.lineTo(96, 446); c.lineTo(178, 396); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.fillRect(116, 388, 68, 10)
    const w = d.quote.split(' '), l = ['', '']; let i = 0; for (const t of w) { if (!i && (l[0] + t).length > d.quote.length / 2) i = 1; l[i] += (l[i] ? ' ' : '') + t } l.forEach((t, j) => word(t, 245, 312 + j * 36, 33, '#b3141c', { font: TEXT, max: 370 })); word('Thomas', 245, 386, 25, INK, { font: TEXT }) }

  // Werte
  box(40, 1062, 1000, 212, 26, '#fff6df')
  word(d.name, 80, 1132, 66, INK, { align: 'left', max: 330 }); word([d.passiv, ...d.crazy].join(' · '), 1000, 1126, 34, '#6b5a45', { font: TEXT, align: 'right', max: 560 })
  c.fillStyle = INK; c.fillRect(76, 1150, 928, 5)
  const cells = [['Welle', `${d.wave}/${d.waves}`], ['Kills', String(d.kills)], ['Zeit', d.time], ...(d.win ? [['Nächte', String(d.nights)]] : [])]
  cells.forEach(([a, b], i) => { const x = 76 + 928 * (i + .5) / cells.length; word(b, x, 1222, 74, '#e3262e', { max: 928 / cells.length - 24 }); word(a, x, 1258, 30, INK, { font: TEXT }) })
  word('Schaffst du mehr? pushpulldead.github.io', 540, 1326, 38, '#fff', { font: TEXT, edge: 8 })
}
root.Karte = { paint, W: 1080, H: 1350 }
})(this)
