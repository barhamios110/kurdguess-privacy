# Wara Wara (وەرە وەرە)

A funny moving game for two people. Carry a box, a fridge and a sofa out of a two-floor house, down the stairs and into a pickup. This is the first test: one house, three things.

## Play

1. Install Node.js 20 or newer (nodejs.org).
2. In this folder run `npm start`, then open http://localhost:3100

| | Walk | Grab, let go | Jump |
|---|---|---|---|
| Red | W A S D | E | Space |
| Blue | Arrows | Enter | / |
| Controller | Left stick | X or right trigger | A |

`R` starts again, `M` turns the sound off. With 1 player, the computer moves the blue man.

- One person can carry the box. The fridge and the sofa need two.
- Walk apart while carrying and somebody slips.
- Every knock costs condition. Three stars need more than 75% and less than 2:30.

## Files

- `public/level.js` the house: walls, stairs, pickup and the things to carry
- `public/sim.js` the physics and the rules (no pictures, so it can be tested quickly)
- `public/helper.js` the computer partner
- `public/view.js`, `public/art.js` the picture, the furniture and the people
- `public/main.js` controls, speech bubbles, score
- `npm test` lets two computer players finish the house
