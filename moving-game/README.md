# Wara Wara (وەرە وەرە)

A funny moving company for two people. You drive around an open town, the phone rings, you drive to the customer, carry everything out, drive it back to the workshop with a loose load, repair it and get paid. Thirty customers in six places: town, green village, night bazaar, golden farm, old castle and snow tower.

## Play

1. Install Node.js 20 or newer (nodejs.org).
2. In this folder run `npm start` (or double-click `start-windows.bat`), then open http://localhost:3100

| | Walk, drive | Grab, hammer, get in, kick | Lift up, put down (get out) | Jump, horn |
|---|---|---|---|---|
| Red | W A S D | E | R, F | Space |
| Blue | Arrows | Enter | P, L | / |
| Controller | Left stick | X | RB, LB | A (horn: B) |

Phone: `T` answers, `Y` says no, `Tab` shows the customers. `Esc` is pause, `M` turns the sound off, and in the workshop `G` ends the job early. When you play alone, the computer moves the other man.

## Play with a friend

"Play with friends", then "Make a game", shows a 5-character code. The friend types it under "Join". The first player's computer runs the game.

- On claude.ai both people must be signed in and able to open the page (use Share). No server is needed.
- With this folder, run `HOST=0.0.0.0 npm start` and let the friend open your computer's address on port 3100. `server.js` passes the messages on.
- Or play together on one keyboard.

## Good to know

- One person can carry small things. Big things need two.
- One drives and the other holds the ropes with the grab key. If something falls off, go back and stop within 12 m of it.
- In the workshop, hit when the pointer is in the green.
- Three stars: lose nothing, arrive with 75% or more, and be quick.
- In town: 36 coins, 6 ramps, a football pitch and a tea house.
- Money, stars, coins and equipment are saved in the browser.

## Files

- `public/jobs.js` the customers, their things, prices and equipment (start here to change something)
- `public/level.js` the six buildings and the workshop: walls, stairs, pickup
- `public/sim.js` the physics and rules of carrying and repairing
- `public/map.js` the town: roads, addresses, houses, ramps, coins
- `public/town.js` driving, walking, football and the loose load
- `public/net.js`, `server.js` playing with a friend by code
- `public/helper.js` the computer partner
- `public/view.js`, `public/sets.js`, `public/art.js` the picture
- `public/main.js` home screen, phone, order of a job, controls
- `npm test` lets computer players finish every customer's job
