# Wara Wara (وەرە وەرە)

A funny moving company for two people. The phone rings, you carry everything out of the house, drive it home in a pickup with a loose load, repair it in the workshop and get paid. Thirty customers in six places: town, green village, night bazaar, golden farm, old castle and snow tower.

## Play

1. Install Node.js 20 or newer (nodejs.org).
2. In this folder run `npm start` (or double-click `start-windows.bat`), then open http://localhost:3100

| | Walk, drive | Grab, let go, hammer | Lift up, put down | Jump, horn |
|---|---|---|---|---|
| Red | W A S D | E | R, F | Space |
| Blue | Arrows | Enter | P, L | / |
| Controller | Left stick | X | RB, LB | A (horn: B) |

`M` turns the sound off. In the workshop `G` ends the job early. With 1 player, the computer moves the blue man.

- One person can carry small things. Big things need two.
- On the road Red drives and Blue holds the ropes with Enter. If something falls off, go back and stop within 12 m of it.
- In the workshop, hit when the pointer is in the green.
- Three stars: lose nothing, arrive with 75% or more, and be quick.
- Money, stars and equipment are saved in the browser.

## Files

- `public/jobs.js` the customers, their things, prices and equipment (start here to change something)
- `public/level.js` the six buildings and the workshop: walls, stairs, pickup
- `public/sim.js` the physics and rules of carrying and repairing
- `public/drive.js` the road, the pickup and the loose load
- `public/helper.js` the computer partner
- `public/view.js`, `public/sets.js`, `public/art.js` the picture
- `public/main.js` the order of a job, controls, speech bubbles
- `npm test` lets computer players finish every customer's job
