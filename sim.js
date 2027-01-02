// Push Pull Dead: reine Spiellogik ohne Grafik, läuft im Browser und in Node (Bot-Test).
(function (root) {
'use strict'
const { SKILLS, blocked, merge, stats } = typeof module !== 'undefined' ? require('./skills.js') : root.Skills
const W = 1500, H = 950, WAVES = 10, BOSS_FROM = 8, WAVE_T = 60, TAU = Math.PI * 2

// n: wie viele ein Schlag trifft, fling: Getroffene fliegen in andere hinein
const FAUST = { name: 'Fäuste', dmg: 1.4, every: .42, range: 66, arc: 1.15, n: 1 }
const BARS = [
  { name: '5 kg', dmg: 1.75, every: .42, range: 72, arc: 1.2, n: 1 },
  { name: '15 kg', dmg: 2.4, every: .44, range: 74, arc: 1.2, n: 1 },
  { name: '30 kg', dmg: 3.1, every: .5, range: 76, arc: 1.2, n: 1, fling: true },
  { name: '50 kg', dmg: 5.8, every: .74, range: 80, arc: 1.2, n: 1, fling: true },
  { name: 'Langhantel', dmg: 4.6, every: .72, range: 112, arc: 1.9, n: 99, fling: true },
]
const EGO = { name: 'Ego-Hantel', dmg: 9.2, every: .8, range: 150, arc: 2.1, n: 99, fling: true }
const SPECIALS = {
  stoss: { name: 'Brustpresse', text: 'Stößt alles vor dir weg.', cd: 5, aim: { r: 190, arc: 1 } },
  schrei: { name: 'Kampfschrei', text: 'Betäubt alle in der Nähe.', cd: 10 },
  zug: { name: 'Ranziehen', text: 'Reißt Zombies zu dir.', cd: 7 },
  stampf: { name: 'Stampfer', text: 'Schaden rund um dich.', cd: 7 },
  booster: { name: 'Booster', text: 'Kurz irre schnell, dann ein Tief.', cd: 18 },
}
// on: wie lange die Falle wirkt, cd: wie lange sie danach lädt
const TRAPS = {
  band: { name: 'Laufband', r: 58, on: 0, cd: 1.2, dmg: 0, push: 800 },
  fall: { name: 'Fallende Langhantel', r: 80, on: .5, cd: 8, dmg: 70 },
  box: { name: 'Musikbox', r: 270, on: 3.5, cd: 11, dmg: 52, boom: 135 },
  seil: { name: 'Kabelzug', r: 88, on: 0, cd: 0, dmg: 8 },
  magnesia: { name: 'Magnesia-Wolke', r: 100, on: 5, cd: 6, dmg: 0 },
}
const Z = {
  schlurf: { name: 'Schlurfer', hp: 32, speed: 88, dmg: 12, r: 15, from: 1, weight: 10 },
  cardio: { name: 'Cardio-Zombie', hint: 'sehr schnell, hält wenig aus', hp: 20, speed: 182, dmg: 9, r: 11, from: 2, weight: 5 },
  spuck: { name: 'Spucker', hint: 'spuckt alten Shake aus der Ferne', hp: 34, speed: 75, dmg: 12, r: 15, from: 4, weight: 2.2, keep: 250 },
  rentner: { name: 'Rentner', hint: 'langsam, aber sein Gehstock reicht weit', hp: 60, speed: 52, dmg: 20, r: 15, from: 3, weight: 2.6, cane: 106 },
  bulk: { name: 'Bulker', hint: 'riesig, langsam, wirft dich um', hp: 180, speed: 68, dmg: 26, r: 27, from: 5, weight: 1.3 },
  curl: { name: 'Curler', hint: 'blockt von vorne, greif von hinten an', hp: 70, speed: 84, dmg: 15, r: 17, from: 6, weight: 1.6 },
  influ: { name: 'Influencer', hint: 'treibt mit dem Ringlicht andere an', hp: 45, speed: 80, dmg: 8, r: 15, from: 7, weight: .7, keep: 300 },
}
// Wählbare Figuren: passiv ist die Fähigkeit, die von selbst wirkt
const CHARS = {
  knax: { name: 'KNAX', passiv: 'Rage Quit', text: 'Unter 30 % Leben rastet er aus und schmeißt 5 Sekunden lang mit Computern um sich.' },
  luh: { name: 'Luh', passiv: 'Holzfuß', text: 'Hat er genug eingesteckt, grätscht er von selbst los und fegt bis zu sechs Zombies weg.' },
  kayo: { name: 'Kajo', passiv: 'Bizeps-Flex', text: 'Unter halbem Leben flext sie und steckt danach 12 Sekunden lang kaum noch Schaden ein.' },
  tine: { name: 'Tine', passiv: 'Hüa!', text: 'Mit wenig Leben steigt sie aufs Pferd und ist viel schneller. Zum Abschied tritt es nach hinten aus.' },
  till: { name: 'Till', passiv: 'Radprofi', text: 'Mit wenig Leben steigt er aufs Rad und rast 25 Sekunden lang durchs Gym.' },
  dail: { name: 'Dail', passiv: 'Hirn-Hack', text: 'Wird es knapp, hackt er die Gehirne um sich herum: 6 Sekunden lang fallen die Zombies übereinander her.' },
}
const QUIT = { low: .3, time: 5, cd: 25, every: .28, share: .6, hits: 3 } // share: Anteil vom Leben, den ein Computer abzieht, hits: wie viele er trifft
const FLEX = { low: .5, time: 12, cd: 30, pose: .9, armor: .2 } // armor: so viel vom Schaden kommt noch an
const HORSE = { low: .35, time: 8, cd: 30, speed: 1.8, kick: .45, reach: 175, kills: 5 }, BIKE = { low: .35, time: 25, cd: 55, speed: 1.75 } // cd zählt ab dem Aufsteigen
const HACK = { low: .4, time: 6, cd: 30, r: 330, max: 12, every: .55, share: .25 } // max: so viele auf einmal, share: Anteil vom Leben je Biss
const SLIDE = { pain: 35, cd: 12, time: .45, speed: 740, kills: 6 } // pain: so viel Schaden muss er vorher kassieren
// Ab Welle BOSS_FROM kommt in jeder Welle der nächste, der letzte beendet den Run
const BOSSES = [
  { name: 'Der Vorsatz', hint: 'Lock ihn in die Wand, dann knicken seine Beinchen ein', hp: 15000, speed: 95, dmg: 34, r: 48, charge: 640 },
  { name: 'Der Jahresvertrag', hint: 'Schneller, zäher und nicht kündbar', hp: 20000, speed: 102, dmg: 38, r: 52, charge: 700 },
  { name: 'Thomas', hint: 'Weich seinen Zughilfen aus, sonst zieht er dich ran', hp: 27000, speed: 110, dmg: 42, r: 72, charge: 760, straps: 3 },
]
const PER_WAVE = [56, 74, 92, 112, 134, 165, 200, 130, 155, 180] // Zombies pro Minute
const PTS_PER_WAVE = 3, KILLS_PER_PT = 48, MAX_ZS = 100

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d) }

function newRun(perm, load, who = 'knax') {
  const s = stats(perm)
  const G = {
    who, perm, night: {}, lv: perm, s, load: load.filter(l => s.specials.includes(l)).slice(0, 2), ev: [],
    t: 0, wave: 1, phase: 'wave', left: WAVE_T, spawn: 1.5, over: null, kills: 0, waves: 0, clean: 0, hitThisWave: false, pts: 0,
    p: { x: W / 2, y: H / 2, r: 15, hp: s.hp, max: s.hp, face: 0, dir: 1, moving: false, atk: 0, swing: 0, want: 0, wantA: 0, hits: 0, inv: 1, dodge: 0, dodgeCd: 0, dx: 1, dy: 0, cd: [0, 0], boost: 0, crash: 0, fresh: 0, calm: 0, run: 0, kick: 1, kicking: 0, plate: 1, grab: 1, rage: 6, stun: 0, spin: 0, revived: false, cheated: false, pain: 0, slide: 0, slideA: 0, slideCd: 0, quit: 0, quitCd: 0, hurl: 0, hurlA: 0, pcs: 0, flex: 0, tough: 0, toughCd: 0, ride: 0, rideCd: 0, hackCd: 0, bucked: false, vx: 0, vy: 0 },
    buddies: [], zs: [], shots: [], fly: [], drops: [], traps: [], boss: null,
  }
  helpers(G)
  // Die ersten stehen schon im Raum, damit es sofort losgeht
  for (const [x, y] of [[W / 2 - 330, H / 2 - 40], [W / 2 + 350, H / 2 + 60], [W / 2 + 40, H / 2 + 300]]) spawnZ(G, 'schlurf', x, y)
  return G
}
const has = (G, id) => G.s.crazy.includes(id)
function helpers(G) {
  const want = [...(G.s.buddy ? ['kumpel'] : []), ...(has(G, 'trainer') ? ['kunde', 'kunde', 'kunde'] : [])]
  for (let i = G.buddies.length; i < want.length; i++) G.buddies.push({ kind: '', x: G.p.x - 40, y: G.p.y + i * 25 - 30, atk: 0, swing: 0, dir: 1, face: 0, tired: 5 + i * 2 })
  G.buddies.forEach((b, i) => { b.kind = want[i] })
}
const weapon = G => !G.s.bar || has(G, 'kran') ? FAUST : has(G, 'ego') ? EGO : BARS[G.s.bar - 1]

// ---------- Pause: lernen, Fallen stellen, weiter ----------
function learn(G, id) {
  if (G.phase !== 'pause' || G.over || blocked(G.lv, id) || Math.floor(G.pts) < SKILLS[id].cost) return false
  const p = G.p, before = G.s
  G.pts -= SKILLS[id].cost; G.night[id] = (G.night[id] || 0) + 1
  G.lv = merge(G.perm, G.night); G.s = stats(G.lv)
  p.hp = Math.min(G.s.hp, p.hp + Math.max(0, G.s.hp - before.hp)); p.max = G.s.hp
  if (G.s.specials.length > before.specials.length) G.load = [G.load[1], G.s.specials.find(x => !before.specials.includes(x))]
  helpers(G)
  return true
}
const trapMax = (G, type) => G.s.traps[type] ? (G.s.traps[type] > 2 ? 2 : 1) * G.s.trapMore : 0
const trapLeft = (G, type) => trapMax(G, type) - G.traps.filter(t => t.type === type).length
function place(G, type) { // sind alle verbaut, wandert die älteste hierher
  if (G.phase !== 'pause' || !trapMax(G, type)) return false
  if (trapLeft(G, type) <= 0) G.traps.splice(G.traps.findIndex(t => t.type === type), 1)
  G.traps.push({ type, x: clamp(G.p.x, 90, W - 90), y: clamp(G.p.y, 70, H - 60), r: TRAPS[type].r, on: 0, cd: 0 })
  return true
}
function next(G) {
  if (G.phase !== 'pause' || G.over) return
  G.wave++; G.phase = 'wave'; G.left = WAVE_T; G.spawn = .5; G.hitThisWave = false; G.p.inv = 1
  if (G.wave >= BOSS_FROM) spawnZ(G, 'boss', W / 2, -20)
  G.ev.push({ t: 'waveStart', wave: G.wave })
}
// Dauerhafte Punkte nach dem Tod: je mehr Wellen, desto mehr. Ohne geschaffte Welle nichts, sonst lohnt sich sofortiges Aufgeben
const reward = G => ({ start: G.waves ? 1 : 0, wellen: G.waves })
const total = o => o.start + o.wellen

function spawnZ(G, type, x, y) {
  const d = type === 'boss' ? BOSSES[G.wave - BOSS_FROM] : Z[type], k = type === 'boss' ? 1 : 1 + .28 * (G.wave - 1) + .19 * (G.wave - 1) ** 2
  if (x === undefined) {
    const side = Math.random() * 4 | 0, j = (Math.random() - .5) * 170
    ;[x, y] = [[W / 2 + j, -30], [W + 30, H / 2 + j], [W / 2 + j, H + 30], [-30, H / 2 + j]][side]
  }
  const z = { type, x, y, r: d.r, hp: d.hp * k, max: d.hp * k, speed: d.speed * (.88 + Math.random() * .24) * (1 + .02 * (G.wave - 1)), dmg: d.dmg * (1 + .12 * (G.wave - 1)),
    face: Math.atan2(H / 2 - y, W / 2 - x), dir: 1, wind: 0, rest: 0, stun: 0, kx: 0, ky: 0, flash: 0, cd: 1 + Math.random() * 2, id: Math.random(), hasted: false }
  if (type === 'boss') { G.boss = z; z.tier = G.wave - BOSS_FROM; z.charge = d.charge; z.state = 'chase'; z.st = 3 }
  G.zs.push(z)
  return z
}

function pickType(w) {
  const l = Object.keys(Z).filter(k => Z[k].from <= w)
  let sum = l.reduce((a, k) => a + Z[k].weight, 0) * Math.random()
  return l.find(k => (sum -= Z[k].weight) <= 0) || 'schlurf'
}

const heal = (G, n) => { G.p.hp = Math.min(G.p.max, G.p.hp + n) }
function hurt(G, z, d, from, push, crit) {
  if (z.hp <= 0) return
  const a = Math.atan2(z.y - from.y, z.x - from.x), s = G.s
  if (z.type === 'curl' && z.stun <= 0 && angDiff(z.face, a + Math.PI) < 1.1) { d *= .2; push *= .3; G.ev.push({ t: 'block', x: z.x, y: z.y }) }
  if (z.type === 'boss') { push = 0; if (z.state === 'down') { d *= 2.5; crit = true } }
  else if (s.execute && z.hp < z.max * s.execute) d = z.hp + 1
  z.hp -= d; z.flash = .12
  if (z.type === 'bulk') push *= .35
  if (z.type === 'rentner' && z.wind > 0) push *= .1 // stützt sich beim Ausholen ab
  z.kx += Math.cos(a) * push; z.ky += Math.sin(a) * push
  G.ev.push({ t: 'hit', x: z.x, y: z.y, a, d, crit, big: z.r > 25 })
  if (z.hp > 0) return
  G.kills++; G.pts += s.focus / KILLS_PER_PT
  if (s.whey && G.kills % 12 === 0) { heal(G, s.whey); G.ev.push({ t: 'heal', x: G.p.x, y: G.p.y }) }
  if (has(G, 'stack')) heal(G, 2.5)
  if (Math.random() < s.bars) G.drops.push({ x: z.x, y: z.y })
  G.ev.push({ t: 'kill', x: z.x, y: z.y, a, type: z.type, r: z.r })
  if (z.type === 'boss') { G.boss = null; if (G.wave === WAVES) { G.waves = WAVES; if (!G.hitThisWave) G.clean++; G.over = 'win'; G.ev.push({ t: 'win' }) } }
}
// Wirft den Zombie. Ob er noch lebt, ist egal: Er reißt jeden mit, den er trifft.
function fling(G, z, a, d, v, heavy) {
  if (z.type === 'boss' || (z.type === 'bulk' && !heavy) || G.fly.some(o => o.z === z)) return
  G.fly.push({ kind: 'body', z, x: z.x, y: z.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5, d: d * G.s.fly, hit: new Set([z]) })
}
function lose(G, d) { // Leben abziehen und alles, was einen retten kann
  const p = G.p
  p.hp -= d
  if (G.s.cheat && !p.cheated && p.hp < p.max * .25) { p.cheated = true; p.hp = p.max; p.inv = 1; G.ev.push({ t: 'cheat', x: p.x, y: p.y }) }
  if (p.hp > 0) return
  if (G.s.revive && !p.revived) {
    p.revived = true; p.hp = p.max * .4; p.inv = 2
    G.ev.push({ t: 'revive', x: p.x, y: p.y })
    for (const z of G.zs) if (dist(z, p) < 220) { z.stun = 1.5; hurt(G, z, 1, p, 500) }
  } else { p.hp = 0; G.over = 'dead'; G.ev.push({ t: 'dead', x: p.x, y: p.y }) }
}
function hitPlayer(G, d, from, push) {
  const p = G.p
  if (p.inv > 0 || G.over) return
  if (Math.random() < G.s.luck) { p.inv = .4; G.ev.push({ t: 'miss', x: p.x, y: p.y }); return }
  const a = Math.atan2(p.y - from.y, p.x - from.x)
  d *= G.s.armor * (p.tough > 0 ? FLEX.armor : 1) * (has(G, 'brusttag') && angDiff(a, p.face) < 1.2 ? 1.8 : 1)
  p.inv = .55; p.calm = 0; p.pain += d; G.hitThisWave = true
  p.vx += Math.cos(a) * push; p.vy += Math.sin(a) * push
  G.ev.push({ t: 'ouch', x: p.x, y: p.y, d })
  lose(G, d)
}

const power = G => { const p = G.p, s = G.s; return s.dmg * (p.moving ? 1 + s.runDmg : 1) * (p.hp < p.max / 2 ? 1 + s.low : 1) * (has(G, 'marathon') ? 1 + .9 * p.run : 1) }
const trapLv = (G, t) => G.s.trapDmg * (.65 + .35 * (G.s.traps[t.type] || 1))
const trapPower = (G, t) => TRAPS[t.type].dmg * trapLv(G, t) * (1 + .3 * (G.wave - 1))
const nearest = (G, o, max, not) => { let b = null, m = max; for (const z of G.zs) { if (z === not || z.hp <= 0) continue; const d = dist(z, o) - z.r; if (d < m) { m = d; b = z } } return b }
const around = (G, o, r) => G.zs.filter(z => z.hp > 0 && dist(z, o) - z.r < r)
// Genau der Kegel, der auch gezeichnet wird: Es zählt, wer ihn mit dem Körper berührt, die Nächsten zuerst
const inCone = (G, a, r, arc) => around(G, G.p, r).filter(z => { const d = dist(z, G.p); return d <= z.r || angDiff(Math.atan2(z.y - G.p.y, z.x - G.p.x), a) < arc + Math.asin(z.r / d) }).sort((u, v) => dist(u, G.p) - dist(v, G.p))
const targets = (G, a) => { const w = weapon(G); return inCone(G, a, w.range * G.s.reach, w.arc).slice(0, w.n + G.s.hail) }
const cdOf = (G, id) => SPECIALS[id].cd * G.s.specCd * (id === 'stoss' ? 1 - .1 * G.s.press : 1)

function special(G, i, aim) { // aim: Winkel oder null, dann zielt das Spiel selbst
  const p = G.p, s = G.s, id = G.load[i]
  if (!id || p.cd[i] > 0 || G.over || G.phase === 'pause') return
  p.cd[i] = cdOf(G, id)
  const d = power(G), t = nearest(G, p, 400), a = aim ?? (t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face)
  p.face = a; p.dir = Math.cos(a) < 0 ? -1 : 1
  G.ev.push({ t: 'special', id, x: p.x, y: p.y, a })
  if (id === 'stoss') for (const z of inCone(G, a, SPECIALS.stoss.aim.r, SPECIALS.stoss.aim.arc)) { hurt(G, z, d * (1.5 + .6 * s.press), p, 900 * s.knock); z.stun = Math.max(z.stun, .5) }
  if (id === 'schrei') for (const z of around(G, p, 210)) if (z.type !== 'boss') { z.stun = 2; z.wind = 0 }
  if (id === 'zug') for (const z of around(G, p, 300)) { const q = Math.atan2(p.y - z.y, p.x - z.x), f = Math.max(0, dist(z, p) - 55) * 6; if (z.type !== 'boss') { z.kx = Math.cos(q) * f; z.ky = Math.sin(q) * f; z.stun = 1.3 } hurt(G, z, d * (.6 + .5 * s.pullLv), p, 0) }
  if (id === 'stampf') for (const z of around(G, p, 165)) { hurt(G, z, d * (1.6 + .8 * s.stompLv), p, 380); z.stun = Math.max(z.stun, .8) }
  if (id === 'booster') { p.boost = 4 + s.boostLv; p.crash = 0 }
}
function quake(G) { G.ev.push({ t: 'quake', x: G.p.x, y: G.p.y }); for (const z of around(G, G.p, 175)) { hurt(G, z, power(G) * 2.2, G.p, 260); z.stun = Math.max(z.stun, .5) } }

function stepBoss(G, z, dt) {
  const p = G.p, a = Math.atan2(p.y - z.y, p.x - z.x), rage = z.hp < z.max / 2 ? 1.3 : 1
  z.st -= dt
  if (z.state === 'chase') {
    z.face = a; z.dir = Math.cos(a) < 0 ? -1 : 1
    z.x += Math.cos(a) * z.speed * rage * dt; z.y += Math.sin(a) * z.speed * rage * dt
    if (z.st <= 0) { z.state = dist(z, p) < 170 ? 'slamWind' : BOSSES[z.tier].straps && (z.threw = !z.threw) ? 'throwWind' : 'chargeWind'; z.st = z.state === 'slamWind' ? .95 : .85; z.ca = a; G.ev.push({ t: 'warn', x: z.x, y: z.y }) }
  } else if (z.state === 'slamWind' && z.st <= 0) {
    G.ev.push({ t: 'slam', x: z.x, y: z.y })
    if (dist(z, p) < 165) hitPlayer(G, z.dmg, z, 520)
    z.state = 'chase'; z.st = 2.6 / rage
  } else if (z.state === 'throwWind' && z.st <= 0) { // Fächer aus Zughilfen, in der zweiten Hälfte zwei mehr
    const n = BOSSES[z.tier].straps + (rage > 1 ? 2 : 0); z.face = a; z.dir = Math.cos(a) < 0 ? -1 : 1; G.ev.push({ t: 'throw' })
    for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .28; G.shots.push({ x: z.x + Math.cos(q) * z.r, y: z.y - 18 + Math.sin(q) * z.r, vx: Math.cos(q) * 430, vy: Math.sin(q) * 430, life: 2.4, d: z.dmg * .6, by: z }) }
    z.state = 'chase'; z.st = 1.8 / rage
  } else if (z.state === 'chargeWind' && z.st <= 0) { z.state = 'charge'; z.st = 2.5 } else if (z.state === 'charge') {
    z.x += Math.cos(z.ca) * z.charge * dt; z.y += Math.sin(z.ca) * z.charge * dt
    if (dist(z, p) < z.r + p.r + 6) hitPlayer(G, z.dmg, z, 700)
    for (const t of G.traps) if (dist(z, t) < z.r + t.r) t.cd = 8
    if (z.x < z.r || z.x > W - z.r || z.y < z.r || z.y > H - z.r || z.st <= 0) { z.state = 'down'; z.st = 2.6; G.ev.push({ t: 'crash', x: z.x, y: z.y }) }
  } else if (z.state === 'down' && z.st <= 0) { z.state = 'chase'; z.st = 2.4 / rage }
  z.x = clamp(z.x, z.r - 2, W - z.r + 2); z.y = clamp(z.y, z.r - 2, H - z.r + 2)
}

// KNAX' Rage Quit: wirft abwechselnd auf irgendeinen Zombie in der Nähe
function stepQuit(G, dt) {
  const p = G.p
  if (p.quit <= 0) { if (p.quitCd > 0 || p.hp >= p.max * QUIT.low) return; p.quit = QUIT.time; p.quitCd = QUIT.cd; p.hurl = 0; G.ev.push({ t: 'quit', x: p.x, y: p.y }) }
  p.quit -= dt
  if ((p.hurl -= dt) > 0) return
  p.hurl = QUIT.every; p.side = !p.side
  const near = around(G, p, 430), z = near[Math.random() * near.length | 0], a = p.hurlA = z ? Math.atan2(z.y - p.y, z.x - p.x) : Math.random() * TAU
  G.fly.push({ kind: 'pc', look: p.pcs++ % 4, x: p.x, y: p.y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, life: .85, d: power(G) * 3, share: QUIT.share, left: QUIT.hits, hit: new Set() })
  G.ev.push({ t: 'hurl', x: p.x, y: p.y })
}
// Kajo, Tine, Till und Dail: was passiert, wenn das Leben knapp wird
function stepLow(G, dt) {
  const p = G.p, part = p.hp / p.max
  p.flex = Math.max(0, p.flex - dt); p.tough = Math.max(0, p.tough - dt)
  if (G.who === 'kayo' && p.toughCd <= 0 && part < FLEX.low) { p.flex = FLEX.pose; p.tough = FLEX.time; p.toughCd = FLEX.cd; p.inv = Math.max(p.inv, FLEX.pose); G.ev.push({ t: 'flex', x: p.x, y: p.y }) }
  if (G.who === 'dail' && p.hackCd <= 0 && part < HACK.low) {
    const near = around(G, p, HACK.r).filter(z => z.type !== 'boss').sort((a, b) => dist(a, p) - dist(b, p)).slice(0, HACK.max)
    if (near.length && G.zs.length > 1) { p.hackCd = HACK.cd; for (const z of near) { z.hack = HACK.time; z.wind = 0 } G.ev.push({ t: 'hack', x: p.x, y: p.y }) }
  }
  if (G.who === 'till') {
    if (p.ride > 0) { p.ride = Math.max(0, p.ride - dt); if (!p.ride) G.ev.push({ t: 'dismount', x: p.x, y: p.y }) }
    else if (p.rideCd <= 0 && part < BIKE.low) { p.ride = BIKE.time; p.rideCd = BIKE.cd; G.ev.push({ t: 'bike', x: p.x, y: p.y }) }
  }
  if (G.who !== 'tine') return
  if (p.ride > 0) {
    p.ride = Math.max(0, p.ride - dt)
    if (p.ride < HORSE.kick * .6 && !p.bucked) { p.bucked = true; buck(G) }
    if (!p.ride) G.ev.push({ t: 'dismount', x: p.x, y: p.y })
  } else if (p.rideCd <= 0 && part < HORSE.low) { p.ride = HORSE.time; p.rideCd = HORSE.cd; p.bucked = false; p.inv = Math.max(p.inv, .5); G.ev.push({ t: 'horse', x: p.x, y: p.y }) }
}
// Das Pferd tritt nach hinten aus, also gegen alles, was hinter Tine herläuft
function buck(G) {
  const p = G.p, back = Math.atan2(-p.dy, -p.dx); let n = 0
  G.ev.push({ t: 'buck', x: p.x, y: p.y, a: back }); p.inv = Math.max(p.inv, .8)
  for (const z of inCone(G, back, HORSE.reach, 1.35)) {
    if (z.type === 'boss') { hurt(G, z, power(G) * 6, p, 0); continue }
    z.stun = Math.max(z.stun, 1); z.wind = 0
    if (z.type === 'bulk') hurt(G, z, z.max * .5, p, 700)
    else if (n++ < HORSE.kills) { hurt(G, z, z.hp + 1, p, 500); fling(G, z, Math.atan2(z.y - p.y, z.x - p.x), power(G), 760) }
    else hurt(G, z, power(G), p, 800)
  }
}
// Luhs Holzfuß: Er grätscht dahin, wo die meisten stehen
function startSlide(G) {
  const p = G.p; let best = 0
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU, n = G.zs.filter(z => { const x = z.x - p.x, y = z.y - p.y, l = x * Math.cos(a) + y * Math.sin(a); return z.hp > 0 && l > 0 && l < SLIDE.speed * SLIDE.time && Math.abs(x * Math.sin(a) - y * Math.cos(a)) < z.r + 34 }).length
    if (n > best) { best = n; p.slideA = a }
  }
  if (!best) return
  p.slide = SLIDE.time; p.slideCd = SLIDE.cd; p.pain = 0; p.dodge = 0; p.slid = new Set(); p.swept = 0
  G.ev.push({ t: 'slide', x: p.x, y: p.y, a: p.slideA })
}
function stepSlide(G, dt) {
  const p = G.p
  p.slide -= dt; p.inv = Math.max(p.inv, .25); p.x += Math.cos(p.slideA) * SLIDE.speed * dt; p.y += Math.sin(p.slideA) * SLIDE.speed * dt
  for (const z of G.zs) if (z.hp > 0 && !p.slid.has(z) && dist(z, p) < z.r + 34) {
    p.slid.add(z)
    if (z.type === 'boss') { hurt(G, z, power(G) * 6, p, 0); continue }
    z.stun = Math.max(z.stun, 1); z.wind = 0
    if (z.type === 'bulk') hurt(G, z, z.max * .5, p, 500)
    else if (p.swept++ < SLIDE.kills) { hurt(G, z, z.hp + 1, p, 400); fling(G, z, Math.atan2(z.y - p.y, z.x - p.x), power(G), 620) }
    else hurt(G, z, power(G), p, 600)
  }
}
function stepPlayer(G, dt, inp) {
  const p = G.p, s = G.s, fight = G.phase === 'wave'
  for (const k of ['inv', 'dodgeCd', 'atk', 'swing', 'fresh', 'kicking', 'stun']) p[k] = Math.max(0, p[k] - dt)
  p.cd = p.cd.map(v => Math.max(0, v - dt))
  if (fight) { p.slideCd = Math.max(0, p.slideCd - dt); p.quitCd = Math.max(0, p.quitCd - dt); p.toughCd = Math.max(0, p.toughCd - dt); p.rideCd = Math.max(0, p.rideCd - dt); p.hackCd = Math.max(0, p.hackCd - dt) } // in der Pause lädt nichts
  if (p.boost > 0 && (p.boost -= dt) <= 0) p.crash = 2.5
  p.crash = Math.max(0, p.crash - dt)
  const m = p.stun > 0 ? 0 : Math.hypot(inp.mx, inp.my), wild = has(G, 'marathon')
  p.moving = m > .15
  p.run = clamp(p.run + (p.moving ? dt / 6 : -dt), 0, 1)
  const tempo = p.boost > 0 ? 1.6 : p.crash > 0 ? .7 : 1
  if (p.moving) { p.dx = inp.mx / m; p.dy = inp.my / m }
  let dash = inp.dodge && p.dodgeCd <= 0
  if (dash) p.dodgeCd = s.dodgeCd
  if (has(G, 'stack') && fight && (p.rage -= dt) <= 0) { // Wutanfall: rennt einfach los
    const t = nearest(G, p, 500); p.rage = 5 + Math.random() * 4
    if (t) { const l = dist(t, p) || 1; p.dx = (t.x - p.x) / l; p.dy = (t.y - p.y) / l; dash = true; G.ev.push({ t: 'rage', x: p.x, y: p.y }) }
  }
  if (dash) {
    p.dodge = .22 * s.dodgeLen; p.inv = Math.max(p.inv, s.dodgeInv); p.fresh = 2; p.kicked = new Set(); G.ev.push({ t: 'dodge', x: p.x, y: p.y })
    if (s.drop && has(G, 'legday')) quake(G)
  }
  if (fight && G.who === 'luh' && p.pain >= SLIDE.pain && p.slideCd <= 0 && p.slide <= 0 && p.stun <= 0) startSlide(G)
  if (p.slide > 0) stepSlide(G, dt)
  else if (p.dodge > 0) {
    p.dodge -= dt; p.x += p.dx * 780 * dt; p.y += p.dy * 780 * dt
    if (s.drop) for (const z of G.zs) if (!p.kicked.has(z) && dist(z, p) < z.r + 30) { p.kicked.add(z); hurt(G, z, power(G) * (1 + .7 * s.drop), p, 420) }
  } else if (p.moving) { const v = s.speed * tempo * (p.ride > 0 ? G.who === 'till' ? BIKE.speed : HORSE.speed : 1) * (wild ? 1 + .4 * p.run : 1) * Math.min(1, m); p.x += p.dx * v * dt; p.y += p.dy * v * dt }
  p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-9 * dt); p.vy *= Math.exp(-9 * dt)
  p.x = clamp(p.x, 24, W - 24); p.y = clamp(p.y, 40, H - 20)
  if (!fight) { if (p.moving) { p.face = Math.atan2(p.dy, p.dx); p.dir = p.dx < 0 ? -1 : 1 } return }
  p.calm += dt
  if (p.calm > 4) heal(G, s.regen * dt)
  if (G.who === 'knax') stepQuit(G, dt); else stepLow(G, dt)
  if (has(G, 'stack')) {
    lose(G, 2.2 * dt); if (G.over) return
    for (const z of G.zs) if (z.type !== 'boss' && dist(z, p) < z.r + p.r + 12 && !((z.bump || 0) > G.t)) { z.bump = G.t + .4; hurt(G, z, power(G) * 1.2, p, 300) }
  }
  if (inp.s1) special(G, 0, inp.specAim)
  if (inp.s2) special(G, 1, inp.specAim)
  const w = weapon(G), iron = w === FAUST ? 1 : s.iron
  const aim = inp.aim ?? null
  if (inp.fire && aim !== null) { p.want = .35; p.wantA = aim } // kurz gemerkt, damit ein etwas zu früher Klick nicht verpufft
  else p.want = Math.max(0, p.want - dt)
  const go = p.want > 0 && p.atk <= 0 && p.dodge <= 0 && p.slide <= 0 && p.stun <= 0
  if (go) p.face = p.wantA; else if (p.swing > 0); else if (aim !== null) p.face = aim; else if (p.moving) p.face = Math.atan2(p.dy, p.dx)
  p.dir = Math.cos(p.face) < 0 ? -1 : 1
  if (go) {
    p.want = 0
    p.atk = w.every / s.rate / tempo / (p.fresh > 0 ? 1 + s.afterDodge : 1) / (w === FAUST ? 1 : s.barRate); p.swing = .18; p.side = !p.side
    const inArc = targets(G, p.face)
    const combo = s.combo && inArc.length && ++p.hits % 4 === 0, crit = Math.random() < s.crit, d = power(G) * w.dmg * iron * (crit ? 3 : 1) * (combo ? s.combo : 1)
    G.ev.push({ t: 'swing' })
    for (const z of inArc) { const a = Math.atan2(z.y - p.y, z.x - p.x); hurt(G, z, d, p, 230 * s.knock, crit || combo); if (w.fling) fling(G, z, a, d * .5, 560) }
    if (has(G, 'ego') && w === EGO && Math.random() < .05) { p.stun = .7; G.ev.push({ t: 'foot', x: p.x, y: p.y }); lose(G, 7); if (G.over) return }
  }
  if (s.kick && (p.kick -= dt) <= 0) {
    const r = s.round ? 88 + 10 * s.round : 78, t = nearest(G, p, r * s.reach)
    if (t) {
      p.kick = 2.5 - .35 * s.kick; p.kicking = .25
      const d = power(G) * (1.6 + .6 * s.kick + .6 * s.front + .6 * s.round), hit = s.round ? around(G, p, r * s.reach) : [t]
      G.ev.push({ t: 'kick', x: p.x, y: p.y, a: Math.atan2(t.y - p.y, t.x - p.x), r: s.round ? r * s.reach : 0 })
      for (const z of hit) { hurt(G, z, d, p, 320); if (s.front && (z === t || s.front > 2)) fling(G, z, Math.atan2(z.y - p.y, z.x - p.x), d * (.4 + .2 * s.front), 760) }
      if (has(G, 'legday')) quake(G)
    }
  }
  if (s.plates && (p.plate -= dt) <= 0) {
    const t = nearest(G, p, 430)
    if (t) { p.plate = 2.3 * s.plateCd; const a = aim ?? Math.atan2(t.y - p.y, t.x - p.x); G.ev.push({ t: 'throw' }); for (let i = 0; i < s.plates; i++) { const q = a + (i - (s.plates - 1) / 2) * .35; G.fly.push({ kind: 'plate', x: p.x, y: p.y, vx: Math.cos(q) * 620, vy: Math.sin(q) * 620, life: .8, d: power(G) * 1.8 * s.iron * s.plateDmg, hit: new Set(), back: s.boomerang }) } }
  }
  p.spin += 2.7 * s.bellSpin * dt
  for (const b of bells(G)) for (const z of G.zs) if (dist(z, b) < z.r + b.r && !((z.bell || 0) > G.t)) { z.bell = G.t + .45; hurt(G, z, power(G) * 1.15 * s.bellDmg * s.iron, p, 210 * s.bellSize) }
  if (has(G, 'kran') && (p.grab -= dt) <= 0) {
    const z = nearest(G, p, 120)
    if (z && z.type !== 'boss') { p.grab = 2; const t = G.zs.find(o => o !== z && dist(o, p) > 110 && dist(o, p) < 450), a = aim ?? (t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face); G.ev.push({ t: 'grab', x: p.x, y: p.y }); fling(G, z, a, power(G) * 5, 820, true); hurt(G, z, power(G) * 3, p, 0) }
  }
}
const bells = G => Array.from({ length: G.s.bells }, (_, i) => { const a = G.p.spin + i / G.s.bells * TAU, r = 82 * G.s.reach; return { x: G.p.x + Math.cos(a) * r, y: G.p.y + Math.sin(a) * r, r: 17 * G.s.bellSize } })

function stepTraps(G, dt) {
  for (const t of G.traps) {
    const T = TRAPS[t.type], d = trapPower(G, t), load = T.cd * G.s.trapCd
    if (t.on > 0) {
      t.on -= dt
      if (t.type === 'magnesia') for (const z of around(G, t, t.r)) { z.blind = .3; if (z.type !== 'boss' && !((z.brawl || 0) > G.t)) { const o = nearest(G, z, 45, z); if (o) { z.brawl = G.t + .7; hurt(G, o, z.dmg * (1 + .5 * G.s.traps.magnesia) * G.s.trapDmg, z, 90) } } }
      if (t.on > 0) continue
      t.cd = load
      if (t.type === 'fall') { G.ev.push({ t: 'boom', x: t.x, y: t.y, r: t.r }); for (const z of around(G, t, t.r)) { hurt(G, z, d, t, 200); z.stun = Math.max(z.stun, .6) } }
      if (t.type === 'box') { G.ev.push({ t: 'boom', x: t.x, y: t.y, r: T.boom, drop: true }); for (const z of around(G, t, T.boom)) hurt(G, z, d, t, 520) }
      continue
    }
    if ((t.cd -= dt) > 0) continue
    if (t.type === 'band') { // schleudert nur weg, macht keinen Schaden
      const hit = around(G, t, t.r - 12).filter(z => z.type !== 'boss'), v = T.push * trapLv(G, t)
      if (hit.length) { t.cd = load; G.ev.push({ t: 'belt', x: t.x, y: t.y }) }
      for (const z of hit) { const a = Math.atan2(z.y - G.p.y, z.x - G.p.x), q = z.type === 'bulk' ? v / 2 : v; z.kx = Math.cos(a) * q; z.ky = Math.sin(a) * q; z.stun = Math.max(z.stun, .5) }
    }
    else if (t.type === 'seil') { for (const z of G.zs) if (z.type !== 'boss' && Math.abs(z.x - t.x) < t.r && Math.abs(z.y - t.y) < 14 && !((z.trip || 0) > G.t)) { z.trip = G.t + 3; z.stun = Math.max(z.stun, .9 + .3 * G.s.traps.seil); z.wind = 0; hurt(G, z, d, t, 0) } }
    else if (around(G, t, t.type === 'fall' ? t.r - 20 : t.r).length >= (t.type === 'fall' ? 2 : 1)) { t.on = T.on; if (t.type === 'box') G.ev.push({ t: 'warn', x: t.x, y: t.y }) }
  }
}

function step(G, dt, inp) {
  if (G.over) return
  const p = G.p, s = G.s
  if (G.phase === 'pause') return stepPlayer(G, dt, inp) // nur herumlaufen und Fallen stellen
  G.t += dt; G.left -= dt; G.spawn -= dt
  if (G.spawn <= 0 && G.left > 3 && G.zs.length < MAX_ZS) {
    spawnZ(G, pickType(G.wave))
    G.spawn = WAVE_T / PER_WAVE[G.wave - 1] * (.6 + Math.random() * .8)
  }
  if (G.boss && G.left < 0) G.left = 30 // Nachschub, bis der Boss fällt
  if (G.wave < BOSS_FROM ? G.left <= 0 : !G.boss) {
    G.waves++; if (!G.hitThisWave) G.clean++
    G.pts += PTS_PER_WAVE
    G.ev.push({ t: 'waveEnd', clean: !G.hitThisWave, xs: G.zs.map(z => ({ x: z.x, y: z.y })) })
    G.zs = []; G.shots = []; G.fly = []; G.drops = []; G.phase = 'pause'
    for (const t of G.traps) t.on = t.cd = 0
    p.boost = p.crash = p.slide = p.quit = p.flex = p.tough = p.ride = 0; p.cd = [0, 0]
    heal(G, p.max * s.pauseHeal)
    return
  }
  stepPlayer(G, dt, inp)
  if (G.over) return
  // --- Helfer ---
  for (const b of G.buddies) {
    b.atk -= dt; b.swing = Math.max(0, b.swing - dt)
    if (b.kind === 'kunde' && (b.tired -= dt) < -3) b.tired = 5 + Math.random() * 3
    b.rest = b.kind === 'kunde' && b.tired < 0
    const t = b.rest ? null : nearest(G, b, 230), go = t && dist(b, p) < 260 ? t : p, d = dist(b, go) || 1, stop = go === p ? 55 : 40
    b.moving = d > stop && !b.rest
    if (b.moving) { b.x += (go.x - b.x) / d * 200 * dt; b.y += (go.y - b.y) / d * 200 * dt }
    b.face = Math.atan2(go.y - b.y, go.x - b.x); b.dir = go.x < b.x ? -1 : 1
    if (t && dist(b, t) - t.r < 50 && b.atk <= 0) { b.atk = .7 / s.buddyRate; b.swing = .18; hurt(G, t, power(G) * (b.kind === 'kunde' ? 1.3 : .7 + .4 * s.buddy), b, 200) }
  }
  for (let i = 0; i < G.buddies.length; i++) for (let j = 0; j < i; j++) { const a = G.buddies[i], b = G.buddies[j], d = dist(a, b) || 1; if (d < 32) { a.x += (a.x - b.x) / d + .1; a.y += (a.y - b.y) / d } }
  stepTraps(G, dt)
  // --- Zombies ---
  const lights = G.zs.filter(z => z.type === 'influ'), boxes = G.traps.filter(t => t.type === 'box' && t.on > 0)
  for (const z of G.zs) {
    if (z.hp <= 0) continue
    z.flash = Math.max(0, z.flash - dt); z.blind = Math.max(0, (z.blind || 0) - dt)
    z.x += z.kx * dt; z.y += z.ky * dt; z.kx *= Math.exp(-7 * dt); z.ky *= Math.exp(-7 * dt)
    if (z.type === 'boss') { stepBoss(G, z, dt); continue }
    if (z.stun > 0) { z.stun -= dt; z.wind = 0; continue }
    z.rest = Math.max(0, z.rest - dt); z.cd -= dt
    const lure = boxes.find(t => dist(t, z) < t.r), def = Z[z.type]
    if (z.hack > 0) { // gehackt: geht auf den nächsten Zombie los
      z.hack -= dt; z.wind = 0; const o = nearest(G, z, 900, z)
      if (o) {
        const a = Math.atan2(o.y - z.y, o.x - z.x); z.face = a; z.dir = Math.cos(a) < 0 ? -1 : 1
        if (dist(o, z) > z.r + o.r + 12) { z.x += Math.cos(a) * z.speed * 1.2 * dt; z.y += Math.sin(a) * z.speed * 1.2 * dt }
        else if (z.rest <= 0) { z.rest = HACK.every; hurt(G, o, o.type === 'boss' ? power(G) : o.max * HACK.share * (o.type === 'bulk' ? .5 : 1), z, 120) }
      }
      continue
    }
    if (lure || z.blind > 0) { // sieht den Spieler nicht
      z.wind = 0; const o = lure || nearest(G, z, 200, z)
      if (o && dist(o, z) > z.r + 22) { const a = Math.atan2(o.y - z.y, o.x - z.x); z.face = a; z.dir = Math.cos(a) < 0 ? -1 : 1; z.x += Math.cos(a) * z.speed * dt; z.y += Math.sin(a) * z.speed * dt }
      continue
    }
    const d = dist(z, p), lead = z.id < .5 && p.moving ? Math.min(.9, d / 260) * s.speed : 0
    const a = Math.atan2(p.y + p.dy * lead - z.y, p.x + p.dx * lead - z.x)
    z.hasted = lights.some(l => l !== z && dist(l, z) < 210)
    if (z.type === 'curl') { let q = (a - z.face) % TAU; if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; z.face += clamp(q, -1.7 * dt, 1.7 * dt) } else z.face = a
    z.dir = Math.cos(z.face) < 0 ? -1 : 1
    if (z.wind > 0) { // ausholen: kurze Vorwarnung, in der man weglaufen kann
      z.wind -= dt
      if (!def.cane && d > z.r + p.r) { z.x += Math.cos(a) * z.speed * .75 * dt; z.y += Math.sin(a) * z.speed * .75 * dt } // im Laufen zuschlagen, einfach weggehen reicht nicht
      if (z.wind <= 0) {
        z.rest = def.cane ? 1.1 : .55
        if (def.cane) G.ev.push({ t: 'cane', x: z.x, y: z.y })
        if (d < (def.cane || z.r + p.r + 26)) hitPlayer(G, z.dmg, z, z.type === 'bulk' ? 720 : def.cane ? 420 : 180)
      }
      continue
    }
    if (z.rest > 0) continue
    let sp = z.speed * (z.hasted ? 1.5 : 1), dirn = 1
    if (def.keep) {
      if (d < def.keep - 40) dirn = -.8; else if (d < def.keep + 20) dirn = 0
      if (z.type === 'spuck' && z.cd <= 0 && d < 420) { z.cd = 2.8; G.shots.push({ x: z.x, y: z.y - 20, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, life: 2.4, d: z.dmg }); G.ev.push({ t: 'spit', x: z.x, y: z.y }) }
      if (z.type === 'influ' && z.cd <= 0) { z.cd = 7; if (G.zs.length < MAX_ZS) spawnZ(G, 'schlurf'); G.ev.push({ t: 'flash', x: z.x, y: z.y }) }
    }
    if (d < (def.cane ? def.cane - 14 : z.r + p.r + 8)) { z.wind = def.cane ? .75 : z.type === 'bulk' ? .6 : z.type === 'cardio' ? .28 : .4; continue }
    z.x += Math.cos(a) * sp * dirn * dt; z.y += Math.sin(a) * sp * dirn * dt
  }
  // Auseinanderschieben, damit die Horde kein Klumpen wird
  for (let i = 0; i < G.zs.length; i++) for (let j = i + 1; j < G.zs.length; j++) {
    const u = G.zs[i], v = G.zs[j], dx = v.x - u.x, dy = v.y - u.y, r = (u.r + v.r) * .9, q = dx * dx + dy * dy
    if (q < r * r && q > .01) { const l = Math.sqrt(q), o = (r - l) / l * .25, hu = u.type === 'boss' ? 0 : 1, hv = v.type === 'boss' ? 0 : 1; u.x -= dx * o * hu; u.y -= dy * o * hu; v.x += dx * o * hv; v.y += dy * o * hv }
  }
  // --- Alles, was fliegt ---
  for (const o of G.shots) { o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt; if (Math.hypot(o.x - p.x, o.y - p.y + 18) < 24 && p.inv <= 0) { if (o.by) hitPlayer(G, o.d, o.by, -1100); else hitPlayer(G, o.d, o, 60); o.life = 0 } }
  for (const o of [...G.fly]) {
    o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt
    if (o.x < 20 || o.x > W - 20 || o.y < 20 || o.y > H - 20) { o.x = clamp(o.x, 20, W - 20); o.y = clamp(o.y, 20, H - 20); o.life = Math.min(o.life, 0) }
    if (o.back && o.life < .4) { o.back = false; o.vx *= -1; o.vy *= -1; o.life = .8; o.hit = new Set() }
    if (o.z && o.z.hp > 0) { o.z.x = o.x; o.z.y = o.y; o.z.stun = Math.max(o.z.stun, .35); o.z.kx = o.z.ky = 0 }
    for (const z of G.zs) if (o.life > 0 && z.hp > 0 && !o.hit.has(z) && dist(z, o) < z.r + 22) {
      o.hit.add(z); hurt(G, z, o.share && z.type !== 'boss' ? Math.max(o.d, z.max * o.share * (z.type === 'bulk' ? .5 : 1)) : o.d, o, o.share ? 420 : 260)
      if (o.left && --o.left === 0) o.life = 0
    }
    if (o.kind === 'pc' && o.life <= 0) G.ev.push({ t: 'crashed', x: o.x, y: o.y })
  }
  for (const o of G.drops) { const d = dist(o, p) || 1; if (d < 110) { const v = Math.min(420 * dt, d); o.x += (p.x - o.x) / d * v; o.y += (p.y - o.y) / d * v } if (d < 24) { o.done = true; heal(G, 12); G.ev.push({ t: 'heal', x: p.x, y: p.y }) } }
  G.shots = G.shots.filter(o => o.life > 0); G.fly = G.fly.filter(o => o.life > 0); G.drops = G.drops.filter(o => !o.done)
  G.zs = G.zs.filter(z => z.hp > 0)
}

const api = { W, H, WAVES, BOSS_FROM, BOSSES, WAVE_T, SPECIALS, CHARS, SLIDE, QUIT, FLEX, HORSE, BIKE, HACK, TRAPS, FAUST, Z, newRun, step, learn, place, next, trapMax, trapLeft, weapon, nearest, inCone, targets, bells, cdOf, reward, total, spawnZ }
if (typeof module !== 'undefined') module.exports = api; else root.Sim = api
})(this)
