// Who calls, what they own, and what it pays. Prices are in Iraqi dinars.
import { FLOOR as F } from './level.js';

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
};
const up = (kind, x, z, yaw = 0, id = kind) => ({ ...KINDS[kind], kind, id, yaw, at: [x, F + KINDS[kind].half[1] + .02, z] });
const low = (kind, x, z, yaw = 0, id = kind) => ({ ...KINDS[kind], kind, id, yaw, at: [x, KINDS[kind].half[1] + .02, z] });

export const JOBS = [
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
  { id: 'musician', who: 'Hama the singer', call: 'پیانۆکەم لە گیانم خۆشتر دەوێت!', say: 'I love my piano more than my life!', road: 580, par: 285,
    person: { shirt: '#1f7a6d', trousers: '#2a2a35', sash: '#d8a531', hair: '#14100e', round: 1.16, cap: '#23232c', moustache: true },
    walls: ['#8a78a8', '#d9a35f', '#7fa6a0', '#d9a35f'], stone: '#e6e4ff', curtains: ['#d8a531', '#5a3a7e', '#1f7a6d'],
    items: [up('piano', -5.1, .8), up('tv', 3.2, .8), low('sofa', -3.4, .7)] },
  { id: 'haji', who: 'Haji Baram', call: 'ئەو شێرە لە زێڕە! دەستی لێ مەدەن!', say: 'That lion is gold! Don’t touch it! Well… carry it.', road: 660, par: 400,
    person: { shirt: '#f2ecdc', trousers: '#b99a5b', sash: '#5c2130', hair: '#e8e4dc', round: 1.32, cap: '#5c2130', moustache: true },
    walls: ['#a33b3b', '#e8cf8c', '#e8cf8c', '#d6b36a'], stone: '#fff3c9', curtains: ['#e0b13a', '#7a1f2f', '#e0b13a'],
    items: [up('lion', -5.2, .7), low('washer', -5.6, -1.1), low('sofa', .6, 1.5), up('tv', 3.2, .9), up('vase', 5.5, .2)] },
];

export const PERKS = [
  { id: 'care', name: 'Blankets', what: 'Knocks hurt things much less', price: 60000 },
  { id: 'ropes', name: 'Strong ropes', what: 'The load slides less on the road', price: 80000 },
  { id: 'shoes', name: 'Good shoes', what: 'Walk faster and slip less', price: 100000 },
  { id: 'tools', name: 'New toolbox', what: 'Repairs are easier to hit', price: 70000 },
];

/** What the customer pays. things: [{ price, health, care, lost }], care is the condition before our repairs. */
export function bill(job, things, seconds) {
  const got = things.filter(t => !t.lost), pay = got.reduce((s, t) => s + t.price * t.health / 100, 0);
  const care = things.reduce((s, t) => s + (t.lost ? 0 : t.care), 0) / things.length, quick = seconds < job.par;
  const stars = !got.length ? 0 : 1 + (care >= 75 && got.length === things.length) + quick, tip = stars === 3 ? pay * .25 : stars === 2 ? pay * .1 : 0;
  const round = v => Math.round(v / 250) * 250; return { pay: round(pay), tip: round(tip), total: round(pay) + round(tip), stars, care, quick };
}
