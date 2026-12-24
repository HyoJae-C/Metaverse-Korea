// The helicopter's chat codes and its messages to passengers: all of it that
// the game needs before a helicopter is seen (the flight: core/helicopter.js).

// Chat codes (after "/"), upper or lower case.
export const HELI_CODES = {
  '헬기': 'call', '헬리콥터': 'call', heli: 'call', helicopter: 'call',
  '헬기보내기': 'off', '헬기취소': 'off', helioff: 'off',
};
export const heliCode = (code) => HELI_CODES[String(code ?? '').trim().toLowerCase()] || null;

// Asking someone aboard, on the emote channel: 'heli:<verb>:<target>[:<seat>]'.
export const heliMsg = (verb, target, slot) => `heli:${verb}:${target}` + (slot == null ? '' : `:${slot ? 1 : 0}`);
export function parseHeliMsg(e) {
  const m = /^heli:(invite|join|no|leave|end):([\w-]{1,64})(?::([01]))?$/.exec(String(e));
  return m ? { verb: m[1], target: m[2], slot: m[3] == null ? null : +m[3] } : null;
}
