// What the movers can drive. Every number is compared with the old pickup.
// top: speed on the road. off: speed on grass. pull: how fast it gets going. calm: how much of a bump the load feels. grip: how well the load lies. wall: how much higher the sides are, in metres.
export const CARS = [
  { id: 'pickup', name: 'Old pickup', ku: 'پیکاپی کۆن', what: 'It has always started. Almost always.', price: 0, top: 1, off: 1, pull: 1, turn: 1, calm: 1, grip: 1, wall: 0 },
  { id: 'donkey', name: 'Donkey cart', ku: 'عەرەبانەی کەر', what: 'Slow and very soft for the load. The turbo is a carrot', price: 90000, top: .62, off: 1.2, pull: 1.1, turn: 1.25, calm: .5, grip: 1.5, wall: 0 },
  { id: 'tractor', name: 'Tractor', ku: 'تراکتۆر', what: 'As fast on grass as on the road', price: 160000, top: .78, off: 1.55, pull: .95, turn: 1.1, calm: .7, grip: 1.2, wall: 0 },
  { id: 'truck', name: 'Big truck', ku: 'لۆری', what: 'High sides, so things hardly ever fall out', price: 260000, top: .95, off: .9, pull: .8, turn: .85, calm: .9, grip: 1.1, wall: 1 },
  { id: 'racer', name: 'Racing pickup', ku: 'پیکاپی پێشبڕکێ', what: 'Very fast. Good luck with the load', price: 400000, top: 1.3, off: 1, pull: 1.4, turn: 1.15, calm: 1.15, grip: .85, wall: 0 },
];
export const carOf = id => CARS.find(c => c.id === id) ?? CARS[0];
