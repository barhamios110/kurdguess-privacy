// Two players far apart. One hosts: the whole game runs there and its picture is sent to the friend, who sends back only the keys.
// It uses the room that a page on claude.ai has, or else the small relay in server.js.
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => LETTERS[v % LETTERS.length]).join('');
export const cleanCode = v => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const soon = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);
let room; if (window.claude?.use) room = window.claude.use('room').catch(() => null);

/** role: 'host' or 'guest'. on: { message(data), friend(isHere), end(why) }. Resolves to { send, close }, or throws an Error with a reason to show. */
export async function connect(code, role, on) {
  if (room) { const r = await soon(room, 9000); if (!r) throw Error('Playing with a code does not work here. Both of you need to be signed in to Claude, and the game must be shared with your friend.'); return viaRoom(r, code, role, on); }
  return viaServer(code, role, on);
}
async function viaRoom(base, code, role, on) {
  let r; try { r = await base.join('wara-' + code.toLowerCase()); } catch (e) { throw Error(e?.code === 'not_permitted' ? 'You are not allowed to join from this account.' : 'Could not connect. Try again.'); }
  const other = role === 'host' ? 'guest' : 'host'; let friend = null, done = false, lost = 0, found, seen;
  const me = () => r.peers().find(p => p.sameTab)?.peer, close = () => { if (done) return; done = true; clearInterval(timer); r.leave().catch(() => {}); }, end = why => { if (!done) { close(); on.end(why); } };
  const look = peers => {
    if (done) return; const list = peers.filter(p => !p.sameTab && p.presence?.role === other), p = list.find(q => q.peer === friend) || (friend ? null : list[0]);
    if (p) { lost = 0; if (!friend) { friend = p.peer; if (role === 'host') r.presence({ friend }); found?.(); on.friend(true); } if (role === 'guest' && p.presence.friend && p.presence.friend !== me()) return end('Somebody else is already playing with this code.'); if (p.presence.d && p.presence.d !== seen) { seen = p.presence.d; on.message(seen); } }
    else if (friend && !lost) lost = performance.now();
  };
  const timer = setInterval(() => { look(r.peers()); if (lost && performance.now() - lost > 4000) { lost = 0; friend = null; if (role === 'host') { r.presence({ friend: null }); on.friend(false); } else end('Your friend left the game.'); } }, 500);
  r.onPeers(c => look(c.peers), () => end('The connection was lost.')); await r.presence({ role });
  if (role === 'guest' && !friend) { await soon(new Promise(f => { found = f; }), 6000); if (!friend) { close(); throw Error('No game has this code. Check it with your friend.'); } }
  return { send: d => { if (!done) r.presence({ d }).catch(() => {}); }, close };
}
/** The server that gave us this page. A connection that breaks is opened again for a while, so a bad moment on the phone does not end the game. */
function viaServer(code, role, on) {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join(''), url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play?code=${code}&role=${role}&key=${key}`;
  return new Promise((ok, no) => {
    let ready = false, done = false, lost = 0, ws; const link = { send: d => { if (ws.readyState === 1 && ws.bufferedAmount < 60000) ws.send(JSON.stringify(d)); }, close: () => { if (done) return; done = true; if (ws.readyState === 1) ws.send('"bye"'); ws.close(); } };
    const end = why => { if (done) return; done = true; ws.close(); ready ? on.end(why) : no(Error(why)); };
    function open() {
      let mine; try { mine = ws = new WebSocket(url); } catch { return no(Error('Could not connect. Try again.')); }
      mine.onmessage = e => {
        if (done) return; const m = JSON.parse(e.data); if (m === 'ready') { if (lost) on.back?.(); lost = 0; if (!ready) { ready = true; ok(link); } } else if (m === 'none') end(ready ? 'The game has ended.' : 'No game has this code. Check it with your friend.'); else if (m === 'full') end('Somebody else is already playing with this code.');
        else if (m === 'in') on.friend(true); else if (m === 'out') role === 'host' ? on.friend(false) : end('Your friend left the game.'); else on.message(m);
      };
      mine.onclose = () => { if (done || mine !== ws) return; if (!ready) return end('Could not connect. Try again.'); if (!lost) { lost = performance.now(); on.lost?.(); if (role === 'host') on.friend(false, true); } if (performance.now() - lost > 14000) return end('The connection was lost.'); setTimeout(() => !done && open(), 900); };
    }
    open();
  });
}
