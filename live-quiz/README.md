# KurdGuess Live

A quiz game for TikTok LIVE. Viewers comment **1, 2, 3 or 4** and their character jumps onto that platform. When time runs out, the wrong platforms break one after another and everyone on them falls into the lake, one by one. Winners get points.

## Run it (Windows or Mac)

1. Install [Node.js](https://nodejs.org) version 20 or newer.
2. Open a terminal in this `live-quiz` folder and run `npm install` (only the first time).
3. Run `npm start`.
4. Open http://localhost:3000 in Chrome.
5. Click **Test with fake players** to see it without TikTok.

## Go live

1. In TikTok LIVE Studio or OBS, make a portrait scene (1080 × 1920).
2. Add the Chrome window as a window capture and crop it to the game. Keep that window visible: browsers pause hidden pages.
3. Start your LIVE.
4. In the game, type your TikTok username and click **Connect and play**.

Press **H** to open or close the settings. If the connection drops, the game reconnects by itself.

**Extra for delay:** viewers see your LIVE a few seconds late. Answers still count for this many seconds after the clock ends, while the platforms shake. Raise it if people say their answers came too late.

## Change the questions

Edit `public/questions.json`. `answer` is the number of the right option (1-4). The game mixes the order of the options every time. Run `npm test` afterwards to catch mistakes.

## Good to know

- Comments are read with [tiktok-live-connector](https://github.com/zerodytrash/TikTok-Live-Connector), an unofficial library. It needs no password. TikTok changes can break it; `npm update` usually brings the fix. It uses the Euler Stream service, which limits free use. If you hit the limit, get a key from them and set `EULER_API_KEY`.
- Up to 160 characters are drawn at once. Answers from everyone else still count.
- Scores are kept until you close or reload the page.
- Included: three.js (MIT) and the Vazirmatn font (SIL OFL). Sounds are made by the game itself, except the voice line `public/answer-is.mp3` (ElevenLabs). To use your own voice, replace that file.
