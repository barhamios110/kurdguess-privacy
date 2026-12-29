// The front door. On a phone the game is played from the home screen, so a phone's browser only gets shown how to put it there.
// Computers play in the browser. Inside claude.ai the page stands in a frame and cannot be installed, so there it simply starts.
const $ = id => document.getElementById(id), ua = navigator.userAgent, framed = window !== window.top || !!window.claude;
const apple = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, android = /Android/.test(ua);
const app = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches);
const inside = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|Telegram|; wv\)/i.test(ua);
if (!framed && isSecureContext && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

if (framed || app || !(apple || android) || !isSecureContext) import('./main.js'); else {
  /* a friend's code from the link is kept for the app */
  const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code.length === 5) { try { localStorage.setItem('wara1code', JSON.stringify([code, Date.now()])); } catch {} $('doorCode').hidden = false; $('doorCodeText').textContent = code; }
  $('home').hidden = true; $('door').hidden = false; let ask = null;
  const show = id => { for (const s of document.querySelectorAll('.way')) s.hidden = s.id !== id; };
  show(inside ? 'wayInside' : apple ? 'wayApple' : 'wayAndroid');
  if (inside) { $('browserName').textContent = $('browserNameKu').textContent = apple ? 'Safari' : 'Chrome'; $('openChrome').hidden = !android; $('openChrome').href = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;end`; }
  $('copyLink').onclick = async () => { try { await navigator.clipboard.writeText(location.href); $('copyLink').textContent = 'Copied ✓'; } catch { $('copyLink').textContent = location.host; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!inside) show('wayButton'); });
  $('install').onclick = async () => { if (!ask) return; ask.prompt(); const { outcome } = await ask.userChoice; ask = null; if (outcome !== 'accepted') show('wayAndroid'); };
  addEventListener('appinstalled', () => show('wayDone'));
}
