// Star Match (core/star-match.js), apart so the street needs only this.
// Messages between two players in the shop. Only the star sign and a small
// number (dayMark, 0 to 4) are sent, never the birthday.
export const starMsg = (verb, to, sign, mark = 0) => `starm:${verb}:${to}${sign != null ? `:${sign}:${mark}` : ''}`;
export function parseStar(e) {
  const m = /^starm:(ask|yes|no):([\w-]{1,64})(?::(\d|1[01]):([0-4]))?$/.exec(String(e));
  if (!m || (m[1] !== 'no' && m[3] == null)) return null;
  return { verb: m[1], to: m[2], sign: m[3] == null ? null : Number(m[3]), mark: Number(m[4] || 0) };
}
