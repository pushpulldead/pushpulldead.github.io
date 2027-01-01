// Push Pull Dead: der Skilltree. Neue Skills hier eintragen, der Rest liest nur diese Liste.
// Ein Skill: [id, Name, Stufen, Text, Wirkung(s, Stufe)]. s sind die Werte der Figur, siehe base().
(function (root) {
'use strict'
const base = () => ({
  dmg: 12, hp: 100, speed: 178, rate: 1, reach: 1, knock: 1, crit: 0, execute: 0, armor: 1, luck: 0,
  combo: 0, hail: 0, low: 0, press: 0, dodgeCd: 4, dodgeLen: 1, dodgeInv: .32, afterDodge: 0, regen: 0, runDmg: 0,
  iron: 1, bar: 0, barRate: 1, fly: 1, plates: 0, plateDmg: 1, plateCd: 1, boomerang: false, bells: 0, bellDmg: 1, bellSpin: 1, bellSize: 1,
  kick: 0, front: 0, round: 0, drop: 0, pullLv: 0, stompLv: 0, boostLv: 0, specials: ['stoss', 'schrei'], specCd: 1,
  traps: {}, trapDmg: 1, trapCd: 1, trapMore: 1, whey: 0, pauseHeal: .2, cheat: 0, bars: 0, focus: 1, buddy: 0, buddyRate: 1, revive: 0,
  arms: 0, back: 0, legs: 0, crazy: [],
})
const spec = (s, id) => { if (!s.specials.includes(id)) s.specials.push(id) }

const AREAS = [
  { id: 'push', name: 'Push', color: '#e3262e',
    main: ['bank', 'Bankdrücken', 3, '15 % mehr Schaden pro Stufe.', (s, l) => { s.dmg *= 1 + .15 * l; s.arms += .5 * l }],
    a: [
      ['faust', 'Schnelle Fäuste', 3, 'Du schlägst 12 % schneller pro Stufe.', (s, l) => { s.rate *= 1 + .12 * l }],
      ['kombo', 'Kombo', 3, 'Jeder 4. Schlag trifft doppelt so hart, mit jeder Stufe noch mehr.', (s, l) => { s.combo = 1.5 + .5 * l; s.arms += .2 * l }],
      ['hagel', 'Faust-Hagel', 3, 'Deine Schläge treffen pro Stufe zwei Zombies mehr.', (s, l) => { s.hail = 2 * l; s.arms += .3 * l }]],
    b: [
      ['wucht', 'Wucht', 3, 'Schläge schleudern Zombies 35 % weiter pro Stufe.', (s, l) => { s.knock *= 1 + .35 * l }],
      ['voll', 'Volltreffer', 3, '7 % Chance pro Stufe auf dreifachen Schaden.', (s, l) => { s.crit += .07 * l }],
      ['presse', 'Schwere Presse', 3, 'Die Brustpresse wird stärker und lädt schneller.', (s, l) => { s.press = l; s.arms += .2 * l }]],
    crazy: ['brusttag', 'Jeden Tag Brusttag', 'a', 'Schläge machen 60 % mehr Schaden und schleudern alles weg. Aber: von hinten steckst du fast doppelt so viel ein.', s => { s.dmg *= 1.6; s.knock *= 2.4; s.arms += 1.5 }] },
  { id: 'pull', name: 'Pull', color: '#2f6fde',
    main: ['rudern', 'Rudern', 3, '8 % mehr Reichweite pro Stufe.', (s, l) => { s.reach *= 1 + .08 * l; s.back += .5 * l }],
    a: [
      ['bell', 'Kettlebell', 3, 'Kreist um dich herum. Jede Stufe bringt eine mehr.', (s, l) => { s.bells = l }],
      ['schwung', 'Schwung', 3, 'Kettlebells kreisen schneller und machen 25 % mehr Schaden pro Stufe.', (s, l) => { s.bellDmg *= 1 + .25 * l; s.bellSpin = 1 + .15 * l; s.back += .3 * l }],
      ['schwer', 'Schweres Eisen', 3, 'Größere Kettlebells, die Zombies weiter wegstoßen.', (s, l) => { s.bellSize = 1 + .2 * l; s.bellDmg *= 1 + .1 * l }]],
    b: [
      ['zug', 'Ranziehen', 3, 'Spezialattacke: reißt Zombies zu dir und betäubt sie.', (s, l) => { spec(s, 'zug'); s.pullLv = l; s.back += .3 * l }],
      ['reiss', 'Zerreißen', 3, 'Schwer verletzte Zombies platzen beim nächsten Treffer sofort.', (s, l) => { s.execute = .02 + .08 * l }],
      ['ruecken', 'Breiter Rücken', 3, '7 % weniger Schaden pro Stufe.', (s, l) => { s.armor *= 1 - .07 * l; s.back += .4 * l }]],
    crazy: ['kran', 'Menschlicher Kran', 'a', 'Alle 2 Sekunden packst du einen Zombie, sogar Bulker, und wirfst ihn in die Menge. Aber: Hanteln kannst du nicht mehr halten.', s => { s.back += 1.5 }] },
  { id: 'beine', name: 'Beine', color: '#f08a1d',
    main: ['knie', 'Kniebeuge', 3, '5 % schneller pro Stufe.', (s, l) => { s.speed *= 1 + .05 * l; s.legs += .4 * l }],
    a: [
      ['low', 'Lowkick', 3, 'Du trittst alle paar Sekunden automatisch zu, zusätzlich zur Waffe.', (s, l) => { s.kick = l; s.legs += .3 * l }],
      ['front', 'Frontkick', 3, 'Der Getretene fliegt quer durchs Gym und reißt andere mit.', (s, l) => { s.front = l; s.legs += .3 * l }],
      ['round', 'Roundhouse', 3, 'Dein Kick trifft alle um dich herum.', (s, l) => { s.round = l; s.legs += .3 * l }],
      ['dropk', 'Dropkick', 3, 'Beim Ausweichen trittst du alles um, was im Weg steht.', (s, l) => { s.drop = l; s.legs += .3 * l }]],
    b: [
      ['stampf', 'Stampfer', 3, 'Spezialattacke: Bodenbeben rund um dich.', (s, l) => { spec(s, 'stampf'); s.stompLv = l; s.legs += .2 * l }],
      ['waden', 'Wadenpower', 3, '4 % schneller, und du weichst weiter aus.', (s, l) => { s.speed *= 1 + .04 * l; s.dodgeLen = 1 + .12 * l }]],
    crazy: ['legday', 'Nie wieder Leg Day', 'a', 'Deine Beine sind fertig trainiert: Jeder Kick löst ein Erdbeben aus. Aber: du watschelst nur noch.', s => { s.speed *= .74; s.legs += 2.5 }] },
  { id: 'cardio', name: 'Cardio', color: '#1fa37a',
    main: ['ausdauer', 'Ausdauer', 3, 'Ausweichen lädt 12 % schneller pro Stufe.', (s, l) => { s.dodgeCd *= 1 - .12 * l }],
    a: [
      ['atem', 'Langer Atem', 3, '20 mehr Leben pro Stufe.', (s, l) => { s.hp += 20 * l }],
      ['luft', 'Zweite Luft', 3, 'Nach 4 Sekunden ohne Treffer heilst du langsam.', (s, l) => { s.regen = .8 * l }],
      ['high', 'Runner’s High', 3, '8 % mehr Schaden pro Stufe, solange du läufst.', (s, l) => { s.runDmg = .08 * l }]],
    b: [
      ['sprint', 'Sprintintervalle', 3, 'Nach dem Ausweichen schlägst du 2 Sekunden lang schneller.', (s, l) => { s.afterDodge = .2 * l }],
      ['geist', 'Geisterschritt', 3, 'Beim Ausweichen bist du länger unverwundbar.', (s, l) => { s.dodgeInv = .32 + .12 * l }]],
    crazy: ['marathon', 'Marathon-Freak', 'a', 'Solange du läufst, wirst du immer schneller und stärker. Aber: nur noch 60 % Leben.', s => { s.hp *= .6; s.arms -= .8 }] },
  { id: 'eisen', name: 'Eisen', color: '#6b6f78',
    main: ['wille', 'Eisenwille', 3, 'Hanteln, Scheiben und Kettlebells machen 12 % mehr Schaden pro Stufe.', (s, l) => { s.iron *= 1 + .12 * l; s.arms += .2 * l }],
    a: [
      ['hantel', 'Kurzhantel', 5, '5 kg, 15 kg, 30 kg, 50 kg, Langhantel. Erst trifft sie einen, ab 30 kg fliegt er in andere, am Ende trifft sie alle vor dir.', (s, l) => { s.bar = l; s.arms += .3 * l }],
      ['griff', 'Griffkraft', 3, 'Du schwingst die Hantel 10 % schneller pro Stufe.', (s, l) => { s.barRate = 1 + .1 * l }],
      ['masse', 'Schwungmasse', 3, 'Fliegende Zombies machen 60 % mehr Schaden pro Stufe.', (s, l) => { s.fly = 1 + .6 * l; s.arms += .2 * l }]],
    b: [
      ['scheibe', 'Scheibenwurf', 3, 'Du wirfst automatisch Scheiben. Jede Stufe bringt eine mehr.', (s, l) => { s.plates = l }],
      ['kante', 'Scharfe Kante', 3, 'Scheiben machen 30 % mehr Schaden pro Stufe.', (s, l) => { s.plateDmg = 1 + .3 * l }],
      ['bumerang', 'Bumerang', 3, 'Scheiben kommen schneller, ab Stufe 3 fliegen sie auch zurück.', (s, l) => { s.plateCd = 1 - .15 * l; s.boomerang = l > 2 }]],
    crazy: ['ego', 'Ego-Lifter', 'a', 'Eine absurd große Langhantel mit doppeltem Schaden. Aber: manchmal fällt sie dir auf den Fuß.', s => { s.arms += 1 }] },
  { id: 'geraete', name: 'Geräte', color: '#9a5bd0',
    main: ['haus', 'Hausmeister', 3, 'Fallen sind 20 % stärker pro Stufe.', (s, l) => { s.trapDmg *= 1 + .2 * l }],
    a: [
      ['band', 'Laufband', 3, 'Falle: schleudert Zombies von dir weg, macht aber keinen Schaden. Ab Stufe 3 hast du zwei.', (s, l) => { s.traps.band = l }],
      ['fall', 'Fallende Langhantel', 3, 'Falle: kracht von oben auf eine Gruppe. Ab Stufe 3 hast du zwei.', (s, l) => { s.traps.fall = l }],
      ['box', 'Musikbox', 3, 'Falle: lockt Zombies an und explodiert beim Drop. Ab Stufe 3 hast du zwei.', (s, l) => { s.traps.box = l }]],
    b: [
      ['seil', 'Kabelzug', 3, 'Falle: gespanntes Seil, über das alle stolpern. Ab Stufe 3 hast du zwei.', (s, l) => { s.traps.seil = l }],
      ['magnesia', 'Magnesia-Wolke', 3, 'Falle: Zombies sehen nichts und hauen sich gegenseitig. Ab Stufe 3 hast du zwei.', (s, l) => { s.traps.magnesia = l }],
      ['wartung', 'Wartungsvertrag', 3, 'Fallen laden 15 % schneller pro Stufe.', (s, l) => { s.trapCd = 1 - .15 * l }]],
    crazy: ['besitzer', 'Studiobesitzer', 'a', 'Doppelt so viele Fallen mit 50 % mehr Schaden. Aber: deine eigenen Schläge sind nur noch halb so stark.', s => { s.trapMore = 2; s.trapDmg *= 1.5; s.dmg *= .5 }] },
  { id: 'food', name: 'Ernährung', color: '#d9527e',
    main: ['whey', 'Whey-Shake', 3, 'Alle 12 Kills heilst du dich um 3 Leben pro Stufe.', (s, l) => { s.whey = 3 * l }],
    a: [
      ['kreatin', 'Kreatin', 3, '8 % mehr Schaden und 8 mehr Leben pro Stufe.', (s, l) => { s.dmg *= 1 + .08 * l; s.hp += 8 * l; s.arms += .3 * l }],
      ['reis', 'Reis mit Hähnchen', 3, 'Nach jeder Welle heilst du dich um weitere 20 % pro Stufe.', (s, l) => { s.pauseHeal += .2 * l }],
      ['cheat', 'Cheat Meal', 1, 'Einmal pro Nacht: Unter 25 % Leben wirst du komplett geheilt.', s => { s.cheat = 1 }]],
    b: [
      ['boost', 'Booster', 3, 'Spezialattacke: irre schnell, danach ein kurzes Tief.', (s, l) => { spec(s, 'booster'); s.boostLv = l }],
      ['koffein', 'Koffein', 3, 'Spezialattacken laden 8 % schneller pro Stufe.', (s, l) => { s.specCd *= 1 - .08 * l }],
      ['riegel', 'Proteinriegel', 3, 'Zombies lassen manchmal Riegel fallen, die dich heilen.', (s, l) => { s.bars = .015 * l }]],
    crazy: ['stack', 'Der Stack', 'a', 'Testo, Anabol, Tren im System: dreifacher Schaden, Zombies platzen beim Anrempeln. Aber: dein Leben sinkt ständig, nur Kills heilen dich, und manchmal gehst du einfach durch.', s => { s.dmg *= 3; s.whey = s.pauseHeal = s.cheat = s.regen = s.bars = 0; s.arms += 3; s.back += 2 }] },
  { id: 'kopf', name: 'Kopf', color: '#c99a00',
    main: ['fokus', 'Fokus', 3, 'Kills bringen 20 % mehr Nachtpunkte pro Stufe.', (s, l) => { s.focus = 1 + .2 * l }],
    a: [
      ['partner', 'Trainingspartner', 3, 'Ein Kumpel kämpft an deiner Seite und wird mit jeder Stufe stärker.', (s, l) => { s.buddy = l }],
      ['motiv', 'Motivation', 3, 'Du und deine Helfer schlagt 6 % schneller pro Stufe.', (s, l) => { s.rate *= 1 + .06 * l; s.buddyRate = 1 + .15 * l }]],
    b: [
      ['rep', 'Noch eine Wiederholung', 1, 'Einmal pro Nacht überlebst du einen tödlichen Treffer.', s => { s.revive = 1 }],
      ['tunnel', 'Tunnelblick', 3, 'Unter halbem Leben machst du 12 % mehr Schaden pro Stufe.', (s, l) => { s.low = .12 * l }],
      ['glueck', 'Glück', 3, '4 % Chance pro Stufe, dass ein Treffer dich verfehlt.', (s, l) => { s.luck = .04 * l }]],
    crazy: ['trainer', 'Personal Trainer', 'a', 'Drei Kunden kämpfen für dich. Aber: sie jammern und machen ständig Pause.', () => {}] },
]

const SKILLS = {}, at = (deg, r) => ({ x: Math.cos(deg * Math.PI / 180) * r, y: Math.sin(deg * Math.PI / 180) * r })
AREAS.forEach((A, i) => {
  const mid = i * 45 - 90, add = ([id, name, max, text, fx], deg, r, links, extra) => { SKILLS[id] = { id, name, max, text, fx, area: A.id, color: A.color, cost: 1, links, ...at(deg, r), ...extra } }
  add(A.main, mid, 200, ['start'], { main: true })
  A.a.forEach((n, k) => add(n, mid - 11, 325 + k * 114, [k ? A.a[k - 1][0] : A.main[0]]))
  A.b.forEach((n, k) => add(n, mid + 11.5, 385 + k * 114, [k ? A.b[k - 1][0] : A.main[0]]))
  const [id, name, path, text, fx] = A.crazy, chain = A[path].map(n => n[0])
  add([id, name, 1, text, fx], mid - 5, 425 + A[path].length * 114, [chain[chain.length - 1]], { crazy: true, cost: 5, chain })
})
// Quer verbunden: Ast b führt in den Ast a des nächsten Bereichs und zurück
AREAS.forEach((A, i) => { const b = A.b[1][0], a = AREAS[(i + 1) % 8].a[1][0]; SKILLS[b].links.push(a); SKILLS[a].links.push(b) })
for (const n of Object.values(SKILLS)) for (const l of n.links) if (l !== 'start' && !SKILLS[l].links.includes(n.id) && !n.crazy) SKILLS[l].links.push(n.id)

const MAX_CRAZY = 2
const crazyCount = lv => Object.keys(lv).filter(id => SKILLS[id].crazy && lv[id]).length
// Warum geht ein Skill gerade nicht? Leerer Text heißt: er geht.
function blocked(lv, id) {
  const n = SKILLS[id]
  if ((lv[id] || 0) >= n.max) return 'Voll ausgebaut'
  if (n.crazy) {
    if (crazyCount(lv) >= MAX_CRAZY) return 'Höchstens zwei verrückte Skills'
    if (id === 'kran' && lv.ego || id === 'ego' && lv.kran) return 'Kran und Ego-Lifter passen nicht zusammen'
    const miss = n.chain.find(c => (lv[c] || 0) < SKILLS[c].max)
    return miss ? `Erst ${n.chain.map(c => SKILLS[c].name).join(', ')} voll ausbauen` : ''
  }
  return n.links.some(l => l === 'start' || lv[l]) ? '' : 'Noch nicht verbunden'
}
const merge = (a, b) => { const o = { ...a }; for (const id in b) o[id] = Math.min(SKILLS[id].max, (o[id] || 0) + b[id]); return o }
function stats(lv) {
  const s = base(), ids = Object.keys(SKILLS).filter(id => lv[id])
  for (const id of ids) if (!SKILLS[id].crazy) SKILLS[id].fx(s, lv[id])
  for (const id of ids) if (SKILLS[id].crazy) { SKILLS[id].fx(s); s.crazy.push(id) } // zuletzt, damit sie alles andere verändern
  s.hp = Math.round(s.hp)
  return s
}
const api = { AREAS, SKILLS, blocked, merge, stats }
if (typeof module !== 'undefined') module.exports = api; else root.Skills = api
})(this)
