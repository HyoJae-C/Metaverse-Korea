// Server function: translate one chat line for the 🌐 button
// (src/game/chat-translate.js). Deploy: Supabase dashboard → Edge Functions,
// or `supabase functions deploy translate`. Needs supabase/240_chat_translate.sql
// and the secret GOOGLE_TRANSLATE_KEY (Edge Functions → Secrets).
//
// Only a player signed in with Google can call it (not a guest, not anyone
// with the public key): a guest account costs nothing to make. Each line is
// translated once per language (chat_translations) and every character sent
// to Google is counted against a daily limit per account and for the whole
// game (chat_translate_take in the SQL file).
//
// POST { text, target }  →  { text, source } | { error }
//   target: the game's language code (ko, en, ja, zh, zht, es, …).
//   error: 'auth' (not signed in with Google), 'bad', 'user' / 'all' (daily
//   limit), 'setup' (no key yet), 'failed'.
import { createClient } from 'npm:@supabase/supabase-js@2';

const MAX_CHARS = 200; // a chat line is at most 120 (config.chatMaxLength)
// Game language → Google's code.
const TARGETS: Record<string, string> = {
  ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-CN', zht: 'zh-TW', es: 'es', fr: 'fr',
  pt: 'pt', id: 'id', vi: 'vi', th: 'th', ar: 'ar',
};
// Only the game's own pages may call it from a browser.
const ORIGINS = ['https://moduseoul.com', 'https://www.moduseoul.com', 'https://hyojae-c.github.io', 'http://localhost:5173'];

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Google returns HTML entities even with format=text for a few characters.
const unescape = (s: string) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

Deno.serve(async (req) => {
  const head = cors(req);
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...head, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: head });
  if (req.method !== 'POST') return reply({ error: 'bad' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: who } = jwt ? await admin.auth.getUser(jwt) : { data: null };
  const user = who?.user;
  if (!user || user.is_anonymous) return reply({ error: 'auth' }, 401);

  let body: { text?: unknown; target?: unknown };
  try { body = await req.json(); } catch { return reply({ error: 'bad' }, 400); }
  const text = String(body.text ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  const target = TARGETS[String(body.target ?? '')];
  if (!text || text.length > MAX_CHARS || !target) return reply({ error: 'bad' }, 400);

  const hash = await sha256(text);
  const { data: hit } = await admin.from('chat_translations').select('out, source').eq('hash', hash).eq('target', target).maybeSingle();
  if (hit) return reply({ text: hit.out, source: hit.source });

  const key = Deno.env.get('GOOGLE_TRANSLATE_KEY');
  if (!key) return reply({ error: 'setup' }, 503);
  const { data: ok, error: takeErr } = await admin.rpc('chat_translate_take', { p_user: user.id, p_chars: text.length });
  if (takeErr) return reply({ error: 'setup' }, 503);
  if (ok !== 'ok') return reply({ error: ok }, 429);

  const g = await fetch('https://translation.googleapis.com/language/translate/v2?key=' + encodeURIComponent(key), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: text, target, format: 'text' }),
  }).catch(() => null);
  const j = g && g.ok ? await g.json().catch(() => null) : null;
  const tr = j?.data?.translations?.[0];
  if (!tr?.translatedText) return reply({ error: 'failed' }, 502);
  const out = unescape(String(tr.translatedText)).slice(0, 400);
  const source = tr.detectedSourceLanguage ? String(tr.detectedSourceLanguage).slice(0, 12) : null;
  await admin.from('chat_translations').upsert({ hash, target, source, out });
  return reply({ text: out, source });
});
