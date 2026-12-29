// Who calls, what they own, and what it pays. Prices are in Iraqi dinars.
import { FLOOR as F } from './level.js';
import { possible } from './trouble.js';
const G = F * 2, L = 2.2;      // the top floor of the tower, the hayloft

/** half: half the size in metres. light: one person can carry it. fragile: how much worse a knock is. */
export const KINDS = {
  box: { name: 'Box', half: [.32, .28, .32], mass: 9, light: true, price: 10000 },
  tv: { name: 'TV', half: [.5, .34, .1], mass: 10, light: true, fragile: 1.8, price: 25000 },
  vase: { name: 'Vase', half: [.2, .32, .2], mass: 5, light: true, fragile: 2.4, price: 20000 },
  fridge: { name: 'Fridge', half: [.4, .85, .38], mass: 52, price: 30000 },
  sofa: { name: 'Sofa', half: [1, .4, .44], mass: 44, price: 25000 },
  shelf: { name: 'Bookshelf', half: [.5, .9, .2], mass: 38, price: 20000 },
  table: { name: 'Table', half: [.75, .38, .45], mass: 30, price: 15000 },
  washer: { name: 'Washer', half: [.34, .45, .34], mass: 50, price: 30000 },
  carpet: { name: 'Carpet', half: [1.1, .18, .18], mass: 28, price: 25000 },
  mirror: { name: 'Mirror', half: [.5, .8, .09], mass: 24, fragile: 1.8, price: 35000 },
  piano: { name: 'Piano', half: [.72, .6, .32], mass: 60, fragile: 1.2, price: 60000 },
  lion: { name: 'Golden lion', half: [.55, .5, .26], mass: 60, price: 80000 },
  goat: { name: 'Goat', half: [.42, .42, .2], mass: 18, light: true, alive: true, price: 25000 },
  hens: { name: 'Hens', half: [.32, .28, .28], mass: 8, light: true, alive: true, price: 15000 },
  bed: { name: 'Bed', half: [.95, .34, .5], mass: 44, price: 25000 },
  stove: { name: 'Stove', half: [.34, .42, .32], mass: 46, price: 20000 },
  samovar: { name: 'Samovar', half: [.2, .32, .2], mass: 7, light: true, fragile: 1.4, price: 18000 },
  pot: { name: 'Dolma pot', half: [.46, .34, .46], mass: 40, price: 22000 },
  plant: { name: 'Lemon tree', half: [.24, .55, .24], mass: 10, light: true, fragile: 1.4, price: 12000 },
  melons: { name: 'Melons', half: [.5, .3, .36], mass: 42, fragile: 1.2, price: 20000 },
  clock: { name: 'Old clock', half: [.3, .92, .22], mass: 40, fragile: 1.4, price: 45000 },
  cake: { name: 'Big cake', half: [.3, .36, .3], mass: 7, light: true, fragile: 2.6, price: 30000 },
  safe: { name: 'Safe', half: [.4, .44, .36], mass: 68, price: 70000 },
  chandelier: { name: 'Chandelier', half: [.36, .32, .36], mass: 8, light: true, fragile: 2.4, price: 40000 },
  arcade: { name: 'Arcade', half: [.36, .85, .38], mass: 54, price: 45000 },
  drum: { name: 'Drum', half: [.32, .32, .18], mass: 6, light: true, price: 15000 },
  saz: { name: 'Saz', half: [.18, .52, .1], mass: 4, light: true, fragile: 2, price: 20000 },
  bicycle: { name: 'Bicycle', half: [.7, .44, .12], mass: 12, light: true, price: 18000 },
  statue: { name: 'Old statue', half: [.32, .8, .3], mass: 58, fragile: 1.4, price: 90000 },
  aquarium: { name: 'Aquarium', half: [.6, .4, .3], mass: 48, fragile: 1.8, price: 50000, spill: true },
  /* soft: does not break. ball: rolls. float: falls slowly. spill: loses water when it leans. shaky: a motor. runs: runs away. */
  sheep: { name: 'Sheep', half: [.42, .4, .24], mass: 20, light: true, alive: true, runs: true, price: 30000 },
  parrot: { name: 'Parrot', half: [.24, .42, .24], mass: 5, light: true, alive: true, price: 26000 },
  teddy: { name: 'Giant teddy', half: [.46, .68, .4], mass: 8, light: true, soft: true, price: 20000 },
  balloons: { name: 'Balloons', half: [.36, .6, .36], mass: 2, light: true, float: .12, fragile: .5, price: 12000 },
  football: { name: 'Giant ball', half: [.36, .36, .36], mass: 5, light: true, soft: true, ball: true, price: 14000 },
  fishbowl: { name: 'Fish bowl', half: [.24, .23, .24], mass: 5, light: true, fragile: 2, spill: true, price: 28000 },
  teaset: { name: 'Tea glasses', half: [.32, .16, .24], mass: 4, light: true, fragile: 3, price: 24000 },
  weddingcake: { name: 'Wedding cake', half: [.44, .74, .44], mass: 30, fragile: 2.2, price: 90000 },
  generator: { name: 'Generator', half: [.5, .38, .34], mass: 60, shaky: true, price: 60000 },
  watertank: { name: 'Water tank', half: [.72, .42, .42], mass: 62, price: 40000 },
  anvil: { name: 'Anvil', half: [.38, .28, .22], mass: 66, price: 38000 },
  bathtub: { name: 'Bathtub', half: [.85, .34, .4], mass: 54, price: 55000 },
  cradle: { name: 'Cradle', half: [.52, .44, .32], mass: 24, fragile: 1.2, price: 30000 },
  tandoor: { name: 'Tandoor', half: [.42, .42, .42], mass: 56, fragile: 1.4, price: 36000 },
  daf: { name: 'Daf', half: [.34, .34, .07], mass: 3, light: true, fragile: 1.5, price: 17000 },
  gramophone: { name: 'Gramophone', half: [.3, .44, .3], mass: 8, light: true, fragile: 1.6, price: 36000 },
  armchair: { name: 'Armchair', half: [.48, .46, .44], mass: 30, price: 24000 },
  lamp: { name: 'Lamp', half: [.22, .78, .22], mass: 5, light: true, fragile: 1.8, price: 15000 },
  computer: { name: 'Computer', half: [.4, .3, .28], mass: 9, light: true, fragile: 1.7, price: 42000 },
  sewing: { name: 'Sewing machine', half: [.42, .46, .25], mass: 34, fragile: 1.2, price: 32000 },
};
const on = floor => (kind, x, z, yaw = 0, id = kind) => ({ ...KINDS[kind], kind, id, yaw, at: [x, floor + KINDS[kind].half[1] + .02, z] });
const low = on(0), up = on(F), loft = on(L), attic = on(G);
/** Two or more of the same thing need different names. */
const named = items => { const seen = {}; return items.map(i => { const n = seen[i.kind] = (seen[i.kind] || 0) + 1; return n > 1 ? { ...i, id: i.kind + n } : i; }); };

/** Wall colours (4), curtains (3) and stone for the new houses. */
const LOOKS = [
  [['#7fb0a8', '#e6c08d', '#e2b18f', '#e9d3a6'], ['#d9853b', '#b8433a', '#4d8a5b'], '#ffffff'], [['#e3c48a', '#b9cfa2', '#e8cfa6', '#c9dbc0'], ['#3f7f52', '#d8a531', '#b8433a'], '#fff2d8'],
  [['#c98a6a', '#e4c590', '#d6a77f', '#ecd7ae'], ['#7a1f2f', '#e0b13a', '#2f6d7a'], '#ffe4c4'], [['#92a9c9', '#e3d2b0', '#a9bccb', '#d9dfe2'], ['#2d5f9a', '#e0a52e', '#c8452f'], '#f0f3ff'],
  [['#b58aa5', '#ecd3b0', '#d5a9b5', '#f0dfca'], ['#6d3d73', '#e0a52e', '#2f8f97'], '#fff0ee'],
];
const man = (shirt, trousers, sash, o) => ({ shirt, trousers, sash, moustache: true, round: 1.05, ...o }), woman = (shirt, sash, scarf, o) => ({ shirt, trousers: shirt, sash, scarf, hair: '#3a2018', round: 1.05, woman: true, ...o });
const job = (id, who, call, say, road, par, look, person, items) => ({ id, who, call, say, road, par, person, walls: LOOKS[look][0], curtains: LOOKS[look][1], stone: LOOKS[look][2], items: named(items) });

/** first: calls before the others. boss: the level that brings this big job. It has a building of its own and pays half as much again. */
const early = (j, first) => ({ ...j, first }), boss = (level, plan, j) => ({ ...j, boss: level, plan });
const TOWN = [
  { id: 'grandma', who: 'Grandma Nasrin', call: 'کوڕم، وەرە! ماڵ دەگوازمەوە!', say: 'Come, my son! I am moving house!', road: 360, par: 270,
    person: { shirt: '#5b3f77', trousers: '#4a3463', sash: '#8d6bb0', hair: '#d9d4cc', round: 1.12, woman: true, scarf: '#f1ece0' },
    walls: ['#7fb0a8', '#e6c08d', '#e2b18f', '#e9d3a6'], stone: '#ffffff', curtains: ['#d9853b', '#b8433a', '#4d8a5b'],
    items: [up('box', 3.2, .9, .3), low('fridge', -5.6, -1.2), up('sofa', -5.1, .7)] },
  { id: 'teacher', who: 'Teacher Karwan', call: 'ئاگاتان لە کتێبەکانم بێت!', say: 'Be careful with my books!', road: 430, par: 270,
    person: { shirt: '#e9e2d0', trousers: '#39424e', sash: '#7a5230', hair: '#6b6460', round: .98, moustache: true },
    walls: ['#c9b27c', '#9fb7c4', '#d8c7a4', '#a9bccb'], stone: '#ffe9cf', curtains: ['#2f6d7a', '#c78a2c', '#2f6d7a'],
    items: [up('box', 2.4, 1.2, .2, 'box'), up('box', 3.5, .8, -.3, 'box2'), up('shelf', -5.1, .8), low('table', -4.6, .6)] },
  { id: 'bride', who: 'Shilan the bride', call: 'بەیانی زەماوەندمە! خێرا بن!', say: 'My wedding is tomorrow! Hurry!', road: 500, par: 330,
    person: { shirt: '#c22d6b', trousers: '#8d1f56', sash: '#f0c64a', hair: '#3a2018', round: 1.02, woman: true, scarf: '#f6b9cf' },
    walls: ['#d99bab', '#efd9b4', '#c8d3b0', '#eec3b4'], stone: '#ffe1dc', curtains: ['#f2e3c4', '#c22d6b', '#f0c64a'],
    items: [up('mirror', 3, .9), up('carpet', -5, .8), low('washer', -5.6, -1.1), up('vase', 5.4, .9)] },
  { id: 'musician', who: 'Hama the singer', call: 'پیانۆکەم لە گیانم خۆشتر دەوێت!', say: 'I love my piano more than my life!', road: 580, par: 390,
    person: { shirt: '#1f7a6d', trousers: '#2a2a35', sash: '#d8a531', hair: '#14100e', round: 1.16, cap: '#23232c', moustache: true },
    walls: ['#8a78a8', '#d9a35f', '#7fa6a0', '#d9a35f'], stone: '#e6e4ff', curtains: ['#d8a531', '#5a3a7e', '#1f7a6d'],
    items: [up('piano', -5.1, .8), up('tv', 3.2, .8), low('sofa', -3.4, .7)] },
  { id: 'haji', who: 'Haji Baram', call: 'ئەو شێرە لە زێڕە! دەستی لێ مەدەن!', say: 'That lion is gold! Don’t touch it! Well… carry it.', road: 660, par: 430,
    person: { shirt: '#f2ecdc', trousers: '#b99a5b', sash: '#5c2130', hair: '#e8e4dc', round: 1.32, cap: '#5c2130', moustache: true },
    walls: ['#a33b3b', '#e8cf8c', '#e8cf8c', '#d6b36a'], stone: '#fff3c9', curtains: ['#e0b13a', '#7a1f2f', '#e0b13a'],
    items: [up('lion', -5.2, .7), low('washer', -5.6, -1.1), low('sofa', .6, 1.5), up('tv', 3.2, .9), up('vase', 5.5, .2)] },
  early(job('birthday', 'Naz, 7 years old', 'ئەمڕۆ لەدایکبوونمە! وەرچەکەم ون مەکەن!', 'It is my birthday! Don’t lose my teddy!', 400, 270, 4, woman('#d8588f', '#f0c64a', '#f6b9cf', { round: .9 }), [up('teddy', 3.1, .9), up('cradle', -5.1, .7), low('football', .6, 1.4), low('balloons', -3.4, .7)]), .5),
  boss(3, 'bazaar', job('school', 'The headmaster', 'هەموو قوتابخانەکە دەگوازینەوە! بێدەنگ بن!', 'We are moving the whole school! And be quiet!', 520, 420, 3, man('#39424e', '#2d3546', '#7a1f2f', { hair: '#8a8278' }), [low('shelf', -10.2, .5), low('table', -5.2, .6), low('computer', -7.3, -1.9), low('computer', -1.75, -1.9), low('football', -6.1, 1.9), low('drum', .2, 1.9)])),
];

/** Six places with five customers each. plan: the building in level.js. env: the look and the road, in sets.js and drive.js. */
export const PLACES = [
  { id: 'town', name: 'Our town', ku: 'شارەکەمان', plan: 'house', env: 'town', jobs: TOWN },
  { id: 'village', name: 'Green village', ku: 'گوندی سەوز', plan: 'village', env: 'spring', jobs: [
    job('shepherd', 'Smko the shepherd', 'بزنەکانم ماندوون، با بە سەیارە بڕۆن!', 'My goats are tired. Today they go by car!', 372, 300, 1, man('#e9e2d0', '#6b5a3c', '#8a5a2b', { cap: '#5a4632' }), [low('goat', -8.6, .8), low('goat', -7.2, -1.2, 1), low('carpet', -8.4, -1.7)]),
    job('gulala', 'Aunt Gulala', 'نانی گەرمتان بۆ دەکەم، بەس وەرن!', 'I will bake hot bread for you. Just come!', 404, 300, 0, woman('#2f7d5a', '#f0c64a', '#f6f1e2', { round: 1.3 }), [low('stove', -8.8, .4), low('pot', -7.2, -1.5), low('samovar', -.6, 1.4)]),
    job('gardener', 'Rasul the gardener', 'دارەکانم قسە دەکەن، ئاگاتان لێیان بێت!', 'My trees can hear you. Be nice to them!', 436, 300, 1, man('#5f8a3f', '#4c4a35', '#d8a531', { hair: '#8a8278', round: .95 }), [low('melons', -9, .8), low('table', -3.4, 1.4), low('plant', -7.4, -1.8), low('plant', 3.4, 1.6)]),
    job('newdad', 'Dilshad, a new father', 'کوڕم بوو! خانووی گەورەترم دەوێت!', 'I have a son! I need a bigger house!', 468, 330, 3, man('#3c7fb0', '#3a3f4a', '#f5efe3', { round: 1.1 }), [low('bed', -8.6, .8), low('washer', -10.2, -1.5), low('vase', -.6, 1.5), low('box', 3.4, 1.5)]),
    job('khanzad', 'Khanzad, 100 years old', 'ئەم کاتژمێرە لە من پیرترە!', 'This clock is even older than me!', 500, 345, 4, woman('#3d3550', '#8d6bb0', '#ffffff', { hair: '#ece8e0', round: .92 }), [low('clock', -9.4, -1.6), low('carpet', -8.4, 1.2), low('hens', -3.4, 1.4), low('samovar', 3.4, 1.4)]),
    early(job('sherko', 'Sherko and his sheep', 'مەڕەکانم ڕادەکەن! بیانگرن!', 'My sheep run away! Catch them!', 450, 330, 1, man('#8a5a2b', '#4c4a35', '#e9e2d0', { cap: '#e9e2d0', round: 1.2 }), [low('sheep', -8.4, .8), low('tandoor', -9, -1.2), low('sheep', -2.4, 1.2)]), .5),
    boss(5, 'barn', job('bigwedding', 'The village wedding', 'هەموو گوند بانگهێشتە! کێکەکە بپارێزن!', 'The whole village is invited! Guard the cake!', 540, 420, 0, woman('#e0a52e', '#c22d6b', '#f6f1e2', { round: 1.2 }), [loft('table', -7.2, .7), low('weddingcake', -5.8, .9), low('teaset', -.8, 1.4), low('daf', 1.2, 1.4), loft('daf', -4.6, 1.6), low('sheep', -8, 1.2)])) ] },
  { id: 'bazaar', name: 'Night bazaar', ku: 'بازاڕی شەو', plan: 'bazaar', env: 'night', jobs: [
    job('tea', 'Azad, who sells tea', 'سەرەتا چا، دوایی ئیش!', 'First tea, then work!', 388, 330, 2, man('#8f2a20', '#3a322c', '#f0d9a8', { round: 1.2 }), [low('stove', -11.8, 1.2), low('table', -5.6, .6), low('samovar', -7.3, -1.9), low('samovar', -1.75, -1.9)]),
    job('sweets', 'Rebwar, king of sweets', 'کێکەکە مەخۆن! دەزانم حەزتان لێیەتی!', 'Do not eat the cake! I am watching you!', 420, 330, 4, man('#f5efe3', '#5b3b52', '#c22d6b', { round: 1.38, cap: '#f5efe3' }), [low('fridge', -12, -.6), low('cake', -7.3, -1.9), low('cake', -6.1, 2), low('cake', .2, 2)]),
    job('carpets', 'Omar, 1000 carpets', 'هەزار فەرشم هەیە، ئەمڕۆ تەنها سێ!', 'I have 1000 carpets. Today only three!', 452, 390, 2, man('#2f6d7a', '#a98a55', '#7a1f2f', { hair: '#d9d4cc' }), [low('carpet', -11.4, 1.2), low('carpet', -5.6, .8), low('carpet', -.2, 1.1), low('mirror', -7.3, -2.1)]),
    job('gold', 'Nali, who sells gold', 'ئەگەر سندوقەکە بکەوێت، من دەگریم!', 'If the safe falls, I will cry!', 484, 330, 3, man('#2a2a35', '#2a2a35', '#d8a531', { round: .98 }), [low('safe', -12, .4), low('mirror', -7.3, -2.1), low('chandelier', -1.75, -1.9), low('chandelier', -6.1, 2)]),
    job('games', 'Zana, game hall boss', 'یەک یاری تر و دەڕۆین!', 'One more game and then we go!', 516, 345, 3, man('#c8452f', '#2d3b66', '#23232c', { cap: '#2d3b66', moustache: false, round: .95 }), [low('arcade', -12, .4), low('arcade', -5.4, .5, 1.57), low('tv', -1.75, -1.9), low('drum', .2, 1.9)]),
    early(job('parrots', 'Hesen and his parrot', 'تووتییەکەم هەموو نهێنییەکان دەزانێت!', 'My parrot knows every secret in this town!', 470, 330, 1, man('#3f9a4a', '#3a322c', '#e0a52e', { round: 1.1, cap: '#c8452f' }), [low('armchair', -11.8, .6), low('parrot', -7.3, -1.9), low('gramophone', -1.75, -1.9), low('lamp', -6.1, 2)]), .5),
    boss(6, 'tower', job('hotel', 'The night hotel', 'هۆتێلەکە بەتاڵ دەکەین! میوانەکان نووستوون!', 'We are emptying the hotel. The guests are asleep!', 560, 540, 2, man('#7a1f2f', '#23232c', '#d8a531', { round: 1.15, cap: '#7a1f2f' }), [attic('bathtub', -9.7, .7), up('armchair', -9.6, .4), attic('lamp', 3.6, 1.1), low('gramophone', 1.4, 1.4), up('fishbowl', 2.6, 1.2), low('safe', -7.6, .9)])) ] },
  { id: 'farm', name: 'Golden farm', ku: 'کێڵگەی زێڕین', plan: 'barn', env: 'farm', jobs: [
    job('hiwa', 'Hiwa the farmer', 'مریشکەکانم حەزیان لە سەفەرە!', 'My hens love to travel!', 396, 300, 1, man('#c78a2c', '#4d5a3a', '#7a1f2f', { cap: '#8a6a3a' }), [loft('hens', -4.6, 1.4), loft('hens', -6.6, 1.6), low('melons', -5.8, .8)]),
    job('melonking', 'Jamal the melon king', 'شووتی، شووتی، شووتی! شیرینترین لە دنیا!', 'Melons, melons, melons! The sweetest in the world!', 428, 330, 0, man('#3f9a4a', '#c8452f', '#f5efe3', { round: 1.42 }), [loft('melons', -7.4, .6), low('melons', -6.4, 1), low('melons', -.6, 1.2)]),
    job('kawa', 'Uncle Kawa', 'بزنەکە لەسەر جێگاکەم دەخەوێت!', 'The goat sleeps in my bed! Take both!', 460, 330, 2, man('#7d8f9a', '#55483a', '#e2a72e', { hair: '#d9d4cc', cap: '#6b1f2a' }), [loft('bed', -7.2, .7), low('goat', -5.6, 1), loft('bicycle', -4.8, 1.8)]),
    job('cheese', 'Rezan the cheese maker', 'پەنیرەکەم لە هەموو دنیا بەناوبانگە!', 'My cheese is famous everywhere. Smell it!', 492, 345, 4, woman('#d8a531', '#f5efe3', '#c8452f', { round: 1.22 }), [low('fridge', -8.8, .4), loft('pot', -7.2, .8), low('goat', -.8, 1.4), low('samovar', -5, 1.8)]),
    job('wedding', 'The farm wedding band', 'هەڵپەڕکێ لە سەیارەکەدا دەست پێ دەکات!', 'The dancing starts in the car!', 524, 345, 2, man('#1f7a6d', '#1f7a6d', '#e0b13a', { round: 1.1, cap: '#1f3f3a' }), [loft('piano', -7.2, .7), low('drum', -5.6, 1), low('drum', -.8, 1.4), loft('saz', -4.6, 1.6)]),
    early(job('power', 'Nawzad, the power man', 'کارەبا نییە؟ من هەم!', 'No electricity? You have me!', 470, 330, 3, man('#e0a020', '#2d3b66', '#23232c', { round: 1.3 }), [low('generator', -5.8, .8), loft('watertank', -7.2, .7), low('anvil', -.8, 1.4)]), .5),
    boss(8, 'bazaar', job('circus', 'The circus boss', 'خانمان و بەڕێزان! سێرکەکە دەڕوات!', 'Ladies and gentlemen! The circus is leaving!', 560, 450, 4, man('#c22d2d', '#23232c', '#f0c64a', { round: 1.3, cap: '#23232c' }), [low('anvil', -12, .4), low('sheep', -10, .8), low('football', -6.1, 1.9), low('balloons', -1.75, -1.9), low('parrot', -7.3, -1.9), low('piano', -5.2, .5), low('drum', .2, 1.9)])) ] },
  { id: 'castle', name: 'Old castle', ku: 'قەڵای کۆن', plan: 'castle', env: 'dry', jobs: [
    job('guard', 'Shwan, museum guard', 'تەمەنی دوو هەزار ساڵە! مەیشکێنن!', 'It is 2000 years old. Do not break it today!', 412, 300, 2, man('#4a5a78', '#2d3546', '#8a5a2b', { cap: '#2d3546' }), [up('statue', -9.6, .4), up('vase', -4.4, 1.5), up('vase', -10.6, -1.6)]),
    job('film', 'Soran makes films', 'کامێرا! هەڵیگرن! بڕۆ!', 'Camera! Carry! Action!', 444, 330, 3, man('#23232c', '#6a5a48', '#c8452f', { moustache: false, cap: '#c8452f' }), [up('sofa', -9.6, .8), up('statue', -4.4, -1.4), up('tv', -10.8, -1.6), up('bicycle', -3.6, 1.7)]),
    job('painter', 'Lana the painter', 'ئەم وێنەیە هێشتا تەڕە!', 'The paint is still wet!', 476, 330, 4, woman('#e07a3a', '#2f8f97', '#f0c64a', { round: .95 }), [up('mirror', -9.4, -1.6), up('table', -9.2, .9), up('plant', -4.4, 1.5), up('box', -3.4, 1.6)]),
    job('prince', 'The old prince', 'من شازادەم! دوو چا و یەک تاج!', 'I am a prince! Two teas and one crown, please!', 508, 345, 2, man('#7a1f2f', '#5c2130', '#e2ae3a', { hair: '#e8e4dc', cap: '#e2ae3a', round: 1.25 }), [up('safe', -10.4, .5), up('lion', -8.2, -1.3), up('carpet', -4, -1.5), up('chandelier', -3.6, 1.6)]),
    job('ghost', 'The castle ghost', 'ماندوو بووم لە ترساندنی خەڵک!', 'I am tired of scaring people. I want a flat!', 540, 345, 3, { shirt: '#eef2f6', trousers: '#eef2f6', sash: '#d5dde6', scarf: '#ffffff', hair: '#ffffff', round: 1.05, woman: true, ghost: true }, [up('clock', -10.6, -1.4), up('piano', -9.2, .9), up('mirror', -4.2, -1.8), up('chandelier', -3.6, 1.6)]),
    early(job('dervish', 'Baba Ali, the daf master', 'دەفەکە لێبدەن، ماندوو نابن!', 'Beat the daf and you will never get tired!', 480, 330, 0, man('#f2ecdc', '#f2ecdc', '#3c8f43', { hair: '#e8e4dc', cap: '#c78a2c' }), [up('daf', -4.4, 1.5), up('daf', -10.8, -1.6), up('armchair', -9.4, .6), up('gramophone', -3.6, -1.5)]), .5),
    boss(9, 'castle', job('museum', 'The museum by night', 'پێش هاتنی خۆر، هەموو شتێک بگوازنەوە!', 'Everything must be gone before the sun is up!', 580, 540, 2, woman('#2f6d7a', '#e0b13a', '#23232c', { round: 1 }), [up('statue', -9.6, .4), up('lion', -8, -1.3), up('weddingcake', -4, .9), up('fishbowl', -3.6, 1.7), up('gramophone', -10.8, -1.6), up('vase', -10.8, 1.6)])) ] },
  { id: 'tower', name: 'Snow tower', ku: 'باڵەخانەی بەفر', plan: 'tower', env: 'snow', jobs: [
    job('student', 'Aram the student', 'ببورن، ئاسانسێرەکە تێکچووە!', 'Third floor. Sorry, the lift is broken!', 380, 390, 3, man('#4d8a5b', '#33415c', '#f2b51f', { moustache: false, round: .92 }), [attic('bed', -9.8, .8), attic('box', 3.6, 1.2), up('box', 2.6, 1.2), low('tv', 1.4, 1.4)]),
    job('doctor', 'Doctor Nazdar', 'ماسییەکانم نابێت سەرمایان بێت!', 'My fish must not catch a cold!', 412, 390, 0, woman('#f1f1ec', '#2f8f97', '#8fc4d8', { round: 1 }), [attic('aquarium', -9.6, .6), up('shelf', -9.6, .4), attic('plant', 0, 1.5), low('plant', 1.4, 1.4)]),
    job('ski', 'Baran the ski teacher', 'بەفر جوانە! ڕێگاکە خلیسکە!', 'Snow is beautiful! The road is slippery!', 444, 420, 3, man('#e0532f', '#23406e', '#f5efe3', { cap: '#23406e', moustache: false }), [attic('sofa', -9.7, .8), up('stove', -9.6, .2), attic('bicycle', -.6, 1.5)]),
    job('chef', 'Goran the chef', 'دۆڵمەکە هێشتا گەرمە!', 'Quick, the dolma is still hot!', 476, 420, 4, man('#ffffff', '#39424e', '#c8452f', { round: 1.45 }), [attic('pot', -9.6, .6), up('fridge', -9.6, .4), attic('cake', 3.6, 1.1), low('cake', 1.4, 1.4)]),
    job('mayor', 'The mayor', 'هەموو شتێک! بەیانی پێویستم پێیەتی!', 'I want everything, and I want it now!', 560, 480, 2, man('#2a2a35', '#2a2a35', '#7a1f2f', { hair: '#6b6460', round: 1.35 }), [attic('lion', -9.8, .5), low('piano', -7.6, .9), low('safe', -2.4, 1.2), attic('chandelier', 3.6, 1.1), up('vase', 2.6, 1.2)]),
    early(job('bath', 'Grandpa in the bath', 'هێشتا خۆم دەشۆم! حەوزەکە ببەن!', 'I am still washing! Take the tub anyway!', 480, 450, 4, man('#8fc4d8', '#f1f1ec', '#2f72b0', { hair: '#f1f1ec', moustache: true, round: 1.25 }), [attic('bathtub', -9.7, .7), up('sewing', -9.6, .4), low('fishbowl', 1.4, 1.4), up('lamp', 2.6, 1.2)]), .5),
    boss(10, 'castle', job('palace', 'The snow queen', 'کۆشکەکەم خەریکە دەتوێتەوە! خێرا!', 'My palace is melting! Quick!', 600, 560, 3, woman('#dfeaf5', '#8fc4d8', '#ffffff', { hair: '#ffffff', round: .95 }), [up('bathtub', -9.6, .7), up('piano', -8.2, -1.3), up('generator', -4, -1.4), up('teaset', -3.6, 1.7), up('chandelier', -10.8, 1.6), up('balloons', -10.8, -1.6)])) ] },
];
/** How high each customer speaks: above 1 is young, below 1 is old. The other men take turns. */
const VOICE = { grandma: .94, bride: 1.14, birthday: 1.32, gulala: 1, khanzad: .84, bigwedding: 1.05, cheese: .97, painter: 1.12, ghost: .88, museum: .92, doctor: 1.07, palace: 1.03, haji: .84, kawa: .87, prince: .85, dervish: .86, bath: .82, student: 1.2, games: 1.17 }; let n = 0;
export const JOBS = PLACES.flatMap(p => { p.jobs = p.jobs.map(j => ({ ...j, plan: j.plan ?? p.plan, env: p.env, place: p.id, person: { ...j.person, pitch: VOICE[j.id] ?? [.92, 1.1, .87, 1.16, .95, 1.06][n++ % 6] } })); return p.jobs; });
/** A place opens when two customers of the place before it are done. In a place, two customers call at a time. */
export const isOpen = (n, stars) => n === 0 || PLACES[n].jobs.some(j => j.id in stars) || PLACES[n - 1].jobs.filter(j => j.id in stars).length >= 2;
/** Big jobs wait for their level, and then they come first. */
export const calling = (place, stars, level = 99) => { const left = place.jobs.map((j, i) => ({ j, at: j.boss ? -1 : j.first ?? i })).filter(({ j }) => !(j.id in stars) && !(j.boss > level)); return left.sort((a, b) => a.at - b.at).slice(0, 2).map(q => q.j); };

/** What every level brings. */
const L_ = (n, icon, what) => ({ n, icon, what }), bossOf = i => PLACES[i].jobs.find(j => j.boss);
export const LEVELS = [L_(2, 'hat', 'A straw hat for your character'), ...PLACES.map((p, i) => L_(bossOf(i).boss, 'boss', `Big job in ${p.name}: ${bossOf(i).who}`)), L_(4, 'paint', 'Orange paint for the pickup'), L_(7, 'hat', 'A Kurdish turban for your character'), L_(11, 'hat', 'A golden crown for your character'), L_(12, 'paint', 'Purple paint, only for the best movers')].sort((a, b) => a.n - b.n);

/** Three goals for every job. Each one pays once. s: { care, lost, seconds, knocks, falls, drift } so far. */
export const GOAL_PAY = 10000;
export const goalsOf = job => { const i = JOBS.indexOf(job), fast = Math.round(job.par * .8 / 5) * 5, few = 3 + job.items.length; return [
  { text: 'Arrive with 90% or more', ok: s => !s.lost && s.care >= 90 },
  { text: `Finish in ${Math.floor(fast / 60)}:${String(fast % 60).padStart(2, '0')}`, ok: s => s.seconds <= fast },
  [{ text: `Bump things ${few} times at most`, ok: s => s.knocks <= few }, { text: 'Do not fall down', ok: s => !s.falls }, { text: 'Drift for one second with the load', later: true, ok: s => s.drift >= 1 }][i % 3]]; };

/** The surprise of a visit, or none. done: how many customers were helped, turn: how many jobs were finished. It changes from visit to visit, and trying again keeps it. */
export function surprise(job, done, turn) { const n = JOBS.indexOf(job) + turn; if (done < 2 || n % 5 === 4) return null; const list = possible(job); return list[(n - (n / 5 | 0)) % list.length]; }

export const PERKS = [
  { id: 'care', name: 'Blankets', what: 'Knocks hurt things much less', price: 60000 },
  { id: 'ropes', name: 'Strong ropes', what: 'The load slides less on the road', price: 80000 },
  { id: 'shoes', name: 'Good shoes', what: 'Walk faster and slip less', price: 100000 },
  { id: 'tools', name: 'New toolbox', what: 'Repairs are easier to hit', price: 70000 },
  { id: 'tyres', name: 'Big tyres', what: 'Hold the road on ice, snow and grass', price: 120000 },
  { id: 'gloves', name: 'Strong gloves', what: 'Lift stronger and faster', price: 150000 },
  { id: 'engine', name: 'Big engine', what: 'The pickup is quicker and drives faster', price: 180000 },
  { id: 'turbo', name: 'Turbo tank', what: 'The turbo lasts almost twice as long', price: 200000 },
];

/** Colours for the pickup. The first one is free, the last two come with a level. */
export const PAINTS = [['teal', '#2f8f97', 0], ['red', '#c23a2b', 40000], ['yellow', '#e3a51f', 40000], ['blue', '#2d5fa8', 40000], ['pink', '#d8588f', 60000], ['black', '#26262e', 60000], ['gold', '#d9a73a', 250000], ['orange', '#e8702a', 0, 4], ['purple', '#6d3db0', 0, 12]];

/** What the customer pays. things: [{ price, health, care, lost }], care is the condition before our repairs. */
export function bill(job, things, seconds) {
  const got = things.filter(t => !t.lost), pay = got.reduce((s, t) => s + t.price * t.health / 100, 0);
  const care = things.reduce((s, t) => s + (t.lost ? 0 : t.care), 0) / things.length, quick = seconds < job.par;
  const stars = !got.length ? 0 : 1 + (care >= 75 && got.length === things.length) + quick, tip = (stars === 3 ? pay * .25 : stars === 2 ? pay * .1 : 0) + (job.boss ? pay * .5 : 0);
  const round = v => Math.round(v / 250) * 250; return { pay: round(pay), tip: round(tip), total: round(pay) + round(tip), stars, care, quick };
}
