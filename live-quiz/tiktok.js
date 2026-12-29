// TikTok message shapes. The field names differ between library versions, so read both.
export function toPlayer(u) {
  if (!u) return null;
  const handle = u.displayId || u.uniqueId || '';
  const id = String((u.id && u.id !== '0' && u.id) || (u.userId && u.userId !== '0' && u.userId) || handle);
  if (!id) return null;
  const pic = u.avatarThumb || u.avatarMedium || u.profilePicture;
  const urls = (pic?.urlList || pic?.url || []).filter(x => /^https:\/\//.test(x));
  const avatarUrl = urls.find(x => /\.(jpe?g|webp|png)/.test(x)) || urls[0] || '';
  return { id, name: u.nickname || handle || id, avatarUrl };
}
export const chatText = m => String(m?.content || m?.comment || '');

/** 'name', '@name' or a TikTok link -> 'name'. '' means disconnect, null means not valid. */
export function cleanUsername(s) {
  s = String(s ?? '').trim();
  if (!s) return '';
  s = (s.match(/tiktok\.com\/@([^/?#]+)/)?.[1] || s).replace(/^@/, '');
  return /^[\w.]{2,32}$/.test(s) ? s : null;
}
