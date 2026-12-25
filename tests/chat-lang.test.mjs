import test from 'node:test';
import assert from 'node:assert/strict';
import { looksForeign, mainScript } from '../src/core/chat-lang.js';

// The 🌐 button shows only when a line looks like another language than the
// reader's (game/chat-translate.js).
test('chat-lang: script decides for non-Latin readers', () => {
  assert.equal(mainScript('こんにちは東京'), 'kana');
  assert.equal(mainScript('你好'), 'han');
  assert.equal(looksForeign('안녕하세요', 'ko'), false);
  assert.equal(looksForeign('hello there', 'ko'), true);
  assert.equal(looksForeign('ありがとう', 'ko'), true);
  assert.equal(looksForeign('谢谢你', 'zh'), false);
  assert.equal(looksForeign('谢谢你', 'zht'), false);
  assert.equal(looksForeign('ありがとう', 'zh'), true);
  assert.equal(looksForeign('ขอบคุณ', 'th'), false);
  assert.equal(looksForeign('😀👍 123', 'en'), false);
});

test('chat-lang: Latin readers go by everyday words', () => {
  assert.equal(looksForeign('hi, where is the tower?', 'en'), false);
  assert.equal(looksForeign('hola, cómo estás', 'en'), true);
  assert.equal(looksForeign('hola amigos', 'es'), false);
  assert.equal(looksForeign('merci beaucoup', 'fr'), false);
  assert.equal(looksForeign('thank you', 'fr'), true);
  assert.equal(looksForeign('xin chào bạn', 'en'), true);
  assert.equal(looksForeign('xin chào bạn', 'vi'), false);
  assert.equal(looksForeign('hello', 'vi'), true);
  assert.equal(looksForeign('안녕', 'en'), true);
});
