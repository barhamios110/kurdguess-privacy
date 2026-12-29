# Wara Wara (وەرە وەرە)

A funny moving company for two people. You drive around an open town, the phone rings, you drive to the customer, carry everything out, drive it back to the workshop with a loose load, repair it and get paid. 42 customers in six places: town, green village, night bazaar, golden farm, old castle and snow tower.

## Play

1. Install Node.js 20 or newer (nodejs.org).
2. In this folder run `npm start` (or double-click `start-windows.bat`), then open http://localhost:3100

| | Walk, drive | Grab, hammer, get in, kick | Lift up, put down (get out) | Turn, tip over | Jump, horn |
|---|---|---|---|---|---|
| Red | W A S D | E | R, F | Q, C | Space |
| Blue | Arrows | Enter | P, L | O, K | / |
| Controller | Left stick | X | RB, LB | RT, LT | A (horn: B) |

Phone: `T` answers, `Y` says no, `Tab` shows the customers. `Esc` is pause, `M` turns the sound off, and in the workshop `G` ends the job early. When you play alone, the computer moves the other man.

The voices are recordings (`public/say-*.mp3`); `public/spoken.js` says where each line sits. If you change a line in `LINES` (`main.js`) without a new recording, the character babbles that line instead, and `npm test` tells you which ones are missing.

## Play with a friend

"Play with friends", then "Make a game", shows a 5-character code. The friend types it under "Join". The first player's computer runs the game.

- On claude.ai both people must be signed in and able to open the page (use Share). No server is needed.
- On your own server (below) nobody needs an account, and phones work too. Pause has "Copy invite link".
- At home: run `HOST=0.0.0.0 npm start` and let the friend open your computer's address on port 3100.
- Or play together on one keyboard.

## Good to know

- One person can carry small things. Big things need two.
- Hold the turn key to turn what you carry, press the tip key to put it on its next side: a sofa on its end fits through a door. Two people turn a big thing together.
- Water runs out of the fish bowl and the aquarium when they lean, sheep run away, balloons float, a generator shakes.
- Every job has three goals (care, time and one more). Each pays once.
- Levels bring hats, colours and one big job for every place. The list is under "Levels".
- One drives and the other holds the ropes with the grab key. If something falls off, go back and stop within 12 m of it.
- In the workshop, hit when the pointer is in the green.
- Three stars: lose nothing, arrive with 75% or more, and be quick.
- In town: 36 coins, 6 ramps, a football pitch and a tea house.
- Money, stars, coins and equipment are saved in the browser.
- After your first two customers a job can bring a surprise: the electricity goes (hit the fuse box three times), rain (slippery), a dog that steals small things (pet it), or a child hiding in a box (tip it over).
- Five vehicles under "Buy equipment": old pickup, donkey cart, tractor, big truck, racing pickup.

## Who you are

| | Good | Bad |
|---|---|---|
| Normal | Everything, never tired | |
| Fat | Strongest, lifts fastest, holds the ropes longest | Gets tired early, then has to rest |
| Slim | Fastest, jumps highest | Cannot raise things |

## On a phone

A phone plays from its home screen only. In a phone's browser `door.js` shows how to add the game (one button on Android, steps on iPhone, "open in Safari/Chrome" inside TikTok and Instagram). This needs HTTPS. Computers play in the browser. `sw.js` keeps the game on the phone, so solo play also opens without internet.

## The pickup

`E` is the turbo and `R` the handbrake for drifting. Drifts and jumps bring money and fill the turbo. On a phone there is a stick and four buttons, six while you carry something.

## On your own server

Needs Linux with systemd. As root, install or update with:

```
mkdir -p /root/wara-src && curl -fsSL https://codeload.github.com/barhamios110/kurdguess-privacy/tar.gz/refs/heads/claude/upbeat-franklin-9ny3j3 | tar xz -C /root/wara-src --strip-components=1 && bash /root/wara-src/moving-game/install.sh
```

It prints a Reverse Proxy URL such as `http://127.0.0.1:3100`. Point a site at it (CloudPanel: Add Site, Create a Reverse Proxy) and turn on HTTPS. WebSockets must pass through. The game lives in `/opt/wara-wara` as the service `wara-wara`, with its own user. To remove it: `systemctl disable --now wara-wara && rm -r /opt/wara-wara /etc/systemd/system/wara-wara.service`.

## Files

- `public/jobs.js` the customers, their things, prices and equipment (start here to change something)
- `public/trouble.js` the surprises during a job: power cut, rain, dog, hidden child
- `public/cars.js` what you can drive (numbers), `public/rides.js` how it looks
- `public/level.js` the six buildings and the workshop: walls, stairs, pickup
- `public/sim.js` the physics and rules of carrying and repairing
- `public/map.js` the town: roads, addresses, houses, ramps, coins
- `public/town.js` driving, walking, football and the loose load
- `public/net.js`, `server.js` playing with a friend by code
- `public/people.js` the three bodies, shirts and heads
- `public/helper.js` the computer partner
- `public/view.js`, `public/sets.js`, `public/art.js`, `public/crowd.js` the picture
- `public/main.js` home screen, phone, order of a job, controls
- `npm test` lets computer players finish every customer's job
