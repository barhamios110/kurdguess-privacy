// Who calls, what they own, and what it pays. Prices are in Iraqi dinars.
import { FLOOR as F } from './level.js';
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
  aquarium: { name: 'Aquarium', half: [.6, .4, .3], mass: 48, fragile: 1.8, price: 50000 },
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
];

/** Six places with five customers each. plan: the building in level.js. env: the look and the road, in sets.js and drive.js. */
export const PLACES = [
  { id: 'town', name: 'Our town', ku: 'شارەکەمان', plan: 'house', env: 'town', jobs: TOWN },
  { id: 'village', name: 'Green village', ku: 'گوندی سەوز', plan: 'village', env: 'spring', jobs: [
    job('shepherd', 'Smko the shepherd', 'بزنەکانم ماندوون، با بە سەیارە بڕۆن!', 'My goats are tired. Today they go by car!', 372, 300, 1, man('#e9e2d0', '#6b5a3c', '#8a5a2b', { cap: '#5a4632' }), [low('goat', -8.6, .8), low('goat', -7.2, -1.2, 1), low('carpet', -8.4, -1.7)]),
    job('gulala', 'Aunt Gulala', 'نانی گەرمتان بۆ دەکەم، بەس وەرن!', 'I will bake hot bread for you. Just come!', 404, 300, 0, woman('#2f7d5a', '#f0c64a', '#f6f1e2', { round: 1.3 }), [low('stove', -8.8, .4), low('pot', -7.2, -1.5), low('samovar', -.6, 1.4)]),
    job('gardener', 'Rasul the gardener', 'دارەکانم قسە دەکەن، ئاگاتان لێیان بێت!', 'My trees can hear you. Be nice to them!', 436, 300, 1, man('#5f8a3f', '#4c4a35', '#d8a531', { hair: '#8a8278', round: .95 }), [low('melons', -9, .8), low('table', -3.4, 1.4), low('plant', -7.4, -1.8), low('plant', 3.4, 1.6)]),
    job('newdad', 'Dilshad, a new father', 'کوڕم بوو! خانووی گەورەترم دەوێت!', 'I have a son! I need a bigger house!', 468, 330, 3, man('#3c7fb0', '#3a3f4a', '#f5efe3', { round: 1.1 }), [low('bed', -8.6, .8), low('washer', -10.2, -1.5), low('vase', -.6, 1.5), low('box', 3.4, 1.5)]),
    job('khanzad', 'Khanzad, 100 years old', 'ئەم کاتژمێرە لە من پیرترە!', 'This clock is even older than me!', 500, 345, 4, woman('#3d3550', '#8d6bb0', '#ffffff', { hair: '#ece8e0', round: .92 }), [low('clock', -9.4, -1.6), low('carpet', -8.4, 1.2), low('hens', -3.4, 1.4), low('samovar', 3.4, 1.4)]) ] },
  { id: 'bazaar', name: 'Night bazaar', ku: 'بازاڕی شەو', plan: 'bazaar', env: 'night', jobs: [
    job('tea', 'Azad, who sells tea', 'سەرەتا چا، دوایی ئیش!', 'First tea, then work!', 388, 330, 2, man('#8f2a20', '#3a322c', '#f0d9a8', { round: 1.2 }), [low('stove', -11.8, 1.2), low('table', -5.6, .6), low('samovar', -7.3, -1.9), low('samovar', -1.75, -1.9)]),
    job('sweets', 'Rebwar, king of sweets', 'کێکەکە مەخۆن! دەزانم حەزتان لێیەتی!', 'Do not eat the cake! I am watching you!', 420, 330, 4, man('#f5efe3', '#5b3b52', '#c22d6b', { round: 1.38, cap: '#f5efe3' }), [low('fridge', -12, -.6), low('cake', -7.3, -1.9), low('cake', -6.1, 2), low('cake', .2, 2)]),
    job('carpets', 'Omar, 1000 carpets', 'هەزار فەرشم هەیە، ئەمڕۆ تەنها سێ!', 'I have 1000 carpets. Today only three!', 452, 390, 2, man('#2f6d7a', '#a98a55', '#7a1f2f', { hair: '#d9d4cc' }), [low('carpet', -11.4, 1.2), low('carpet', -5.6, .8), low('carpet', -.2, 1.1), low('mirror', -7.3, -2.1)]),
    job('gold', 'Nali, who sells gold', 'ئەگەر سندوقەکە بکەوێت، من دەگریم!', 'If the safe falls, I will cry!', 484, 330, 3, man('#2a2a35', '#2a2a35', '#d8a531', { round: .98 }), [low('safe', -12, .4), low('mirror', -7.3, -2.1), low('chandelier', -1.75, -1.9), low('chandelier', -6.1, 2)]),
    job('games', 'Zana, game hall boss', 'یەک یاری تر و دەڕۆین!', 'One more game and then we go!', 516, 345, 3, man('#c8452f', '#2d3b66', '#23232c', { cap: '#2d3b66', moustache: false, round: .95 }), [low('arcade', -12, .4), low('arcade', -5.4, .5, 1.57), low('tv', -1.75, -1.9), low('drum', .2, 1.9)]) ] },
  { id: 'farm', name: 'Golden farm', ku: 'کێڵگەی زێڕین', plan: 'barn', env: 'farm', jobs: [
    job('hiwa', 'Hiwa the farmer', 'مریشکەکانم حەزیان لە سەفەرە!', 'My hens love to travel!', 396, 300, 1, man('#c78a2c', '#4d5a3a', '#7a1f2f', { cap: '#8a6a3a' }), [loft('hens', -4.6, 1.4), loft('hens', -6.6, 1.6), low('melons', -5.8, .8)]),
    job('melonking', 'Jamal the melon king', 'شووتی، شووتی، شووتی! شیرینترین لە دنیا!', 'Melons, melons, melons! The sweetest in the world!', 428, 330, 0, man('#3f9a4a', '#c8452f', '#f5efe3', { round: 1.42 }), [loft('melons', -7.4, .6), low('melons', -6.4, 1), low('melons', -.6, 1.2)]),
    job('kawa', 'Uncle Kawa', 'بزنەکە لەسەر جێگاکەم دەخەوێت!', 'The goat sleeps in my bed! Take both!', 460, 330, 2, man('#7d8f9a', '#55483a', '#e2a72e', { hair: '#d9d4cc', cap: '#6b1f2a' }), [loft('bed', -7.2, .7), low('goat', -5.6, 1), loft('bicycle', -4.8, 1.8)]),
    job('cheese', 'Rezan the cheese maker', 'پەنیرەکەم لە هەموو دنیا بەناوبانگە!', 'My cheese is famous everywhere. Smell it!', 492, 345, 4, woman('#d8a531', '#f5efe3', '#c8452f', { round: 1.22 }), [low('fridge', -8.8, .4), loft('pot', -7.2, .8), low('goat', -.8, 1.4), low('samovar', -5, 1.8)]),
    job('wedding', 'The farm wedding band', 'هەڵپەڕکێ لە سەیارەکەدا دەست پێ دەکات!', 'The dancing starts in the car!', 524, 345, 2, man('#1f7a6d', '#1f7a6d', '#e0b13a', { round: 1.1, cap: '#1f3f3a' }), [loft('piano', -7.2, .7), low('drum', -5.6, 1), low('drum', -.8, 1.4), loft('saz', -4.6, 1.6)]) ] },
  { id: 'castle', name: 'Old castle', ku: 'قەڵای کۆن', plan: 'castle', env: 'dry', jobs: [
    job('guard', 'Shwan, museum guard', 'تەمەنی دوو هەزار ساڵە! مەیشکێنن!', 'It is 2000 years old. Do not break it today!', 412, 300, 2, man('#4a5a78', '#2d3546', '#8a5a2b', { cap: '#2d3546' }), [up('statue', -9.6, .4), up('vase', -4.4, 1.5), up('vase', -10.6, -1.6)]),
    job('film', 'Soran makes films', 'کامێرا! هەڵیگرن! بڕۆ!', 'Camera! Carry! Action!', 444, 330, 3, man('#23232c', '#6a5a48', '#c8452f', { moustache: false, cap: '#c8452f' }), [up('sofa', -9.6, .8), up('statue', -4.4, -1.4), up('tv', -10.8, -1.6), up('bicycle', -3.6, 1.7)]),
    job('painter', 'Lana the painter', 'ئەم وێنەیە هێشتا تەڕە!', 'The paint is still wet!', 476, 330, 4, woman('#e07a3a', '#2f8f97', '#f0c64a', { round: .95 }), [up('mirror', -9.4, -1.6), up('table', -9.2, .9), up('plant', -4.4, 1.5), up('box', -3.4, 1.6)]),
    job('prince', 'The old prince', 'من شازادەم! دوو چا و یەک تاج!', 'I am a prince! Two teas and one crown, please!', 508, 345, 2, man('#7a1f2f', '#5c2130', '#e2ae3a', { hair: '#e8e4dc', cap: '#e2ae3a', round: 1.25 }), [up('safe', -10.4, .5), up('lion', -8.2, -1.3), up('carpet', -4, -1.5), up('chandelier', -3.6, 1.6)]),
    job('ghost', 'The castle ghost', 'ماندوو بووم لە ترساندنی خەڵک!', 'I am tired of scaring people. I want a flat!', 540, 345, 3, { shirt: '#eef2f6', trousers: '#eef2f6', sash: '#d5dde6', scarf: '#ffffff', hair: '#ffffff', round: 1.05, woman: true, ghost: true }, [up('clock', -10.6, -1.4), up('piano', -9.2, .9), up('mirror', -4.2, -1.8), up('chandelier', -3.6, 1.6)]) ] },
  { id: 'tower', name: 'Snow tower', ku: 'باڵەخانەی بەفر', plan: 'tower', env: 'snow', jobs: [
    job('student', 'Aram the student', 'ببورن، ئاسانسێرەکە تێکچووە!', 'Third floor. Sorry, the lift is broken!', 380, 390, 3, man('#4d8a5b', '#33415c', '#f2b51f', { moustache: false, round: .92 }), [attic('bed', -9.8, .8), attic('box', 3.6, 1.2), up('box', 2.6, 1.2), low('tv', 1.4, 1.4)]),
    job('doctor', 'Doctor Nazdar', 'ماسییەکانم نابێت سەرمایان بێت!', 'My fish must not catch a cold!', 412, 390, 0, woman('#f1f1ec', '#2f8f97', '#8fc4d8', { round: 1 }), [attic('aquarium', -9.6, .6), up('shelf', -9.6, .4), attic('plant', 0, 1.5), low('plant', 1.4, 1.4)]),
    job('ski', 'Baran the ski teacher', 'بەفر جوانە! ڕێگاکە خلیسکە!', 'Snow is beautiful! The road is slippery!', 444, 420, 3, man('#e0532f', '#23406e', '#f5efe3', { cap: '#23406e', moustache: false }), [attic('sofa', -9.7, .8), up('stove', -9.6, .2), attic('bicycle', -.6, 1.5)]),
    job('chef', 'Goran the chef', 'دۆڵمەکە هێشتا گەرمە!', 'Quick, the dolma is still hot!', 476, 420, 4, man('#ffffff', '#39424e', '#c8452f', { round: 1.45 }), [attic('pot', -9.6, .6), up('fridge', -9.6, .4), attic('cake', 3.6, 1.1), low('cake', 1.4, 1.4)]),
    job('mayor', 'The mayor', 'هەموو شتێک! بەیانی پێویستم پێیەتی!', 'I want everything, and I want it now!', 560, 480, 2, man('#2a2a35', '#2a2a35', '#7a1f2f', { hair: '#6b6460', round: 1.35 }), [attic('lion', -9.8, .5), low('piano', -7.6, .9), low('safe', -2.4, 1.2), attic('chandelier', 3.6, 1.1), up('vase', 2.6, 1.2)]) ] },
];
export const JOBS = PLACES.flatMap(p => { p.jobs = p.jobs.map(j => ({ ...j, plan: p.plan, env: p.env, place: p.id })); return p.jobs; });
/** A place opens when two customers of the place before it are done. In a place, two customers call at a time. */
export const isOpen = (n, stars) => n === 0 || PLACES[n].jobs.some(j => j.id in stars) || PLACES[n - 1].jobs.filter(j => j.id in stars).length >= 2;
export const calling = (place, stars) => place.jobs.filter(j => !(j.id in stars)).slice(0, 2);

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

/** Colours for the pickup. The first one is free. */
export const PAINTS = [['teal', '#2f8f97', 0], ['red', '#c23a2b', 40000], ['yellow', '#e3a51f', 40000], ['blue', '#2d5fa8', 40000], ['pink', '#d8588f', 60000], ['black', '#26262e', 60000], ['gold', '#d9a73a', 250000]];

/** What the customer pays. things: [{ price, health, care, lost }], care is the condition before our repairs. */
export function bill(job, things, seconds) {
  const got = things.filter(t => !t.lost), pay = got.reduce((s, t) => s + t.price * t.health / 100, 0);
  const care = things.reduce((s, t) => s + (t.lost ? 0 : t.care), 0) / things.length, quick = seconds < job.par;
  const stars = !got.length ? 0 : 1 + (care >= 75 && got.length === things.length) + quick, tip = stars === 3 ? pay * .25 : stars === 2 ? pay * .1 : 0;
  const round = v => Math.round(v / 250) * 250; return { pay: round(pay), tip: round(tip), total: round(pay) + round(tip), stars, care, quick };
}
