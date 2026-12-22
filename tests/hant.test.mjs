import { test } from 'node:test';
import assert from 'node:assert/strict';
import { s2t } from '../src/i18n/hant.js';
import { meaning } from '../src/core/vocab.js';
import { WORDS as KO } from '../src/data/words/ko.js';
import { WORDS as KO1 } from '../src/data/words/ko1.js';

// 繁體中文 is made from the simplified text: one character can become
// different traditional ones depending on the word (scripts/i18n/build-hant.mjs).
test('words that need another traditional character', () => {
  const cases = {
    打折: '打折', // a Hong Kong player saw 打摺 (2026-12)
    存折: '存摺', 头发: '頭髮', 出发: '出發', 面包: '麵包', 前面: '前面',
    以后: '以後', 王后: '王后', '购买7天后消失。': '購買7天後消失。',
    干净: '乾淨', 挤干水分: '擠乾水分', '辞职（不干了）': '辭職（不幹了）',
    一只小狗: '一隻小狗', 只有你: '只有你', 护卫舰只能: '護衛艦只能',
    复习: '複習', 复古: '復古', 回复: '回覆', 台风: '颱風', 柜台: '櫃檯',
    别着急: '別著急', 自制泡菜: '自製泡菜', 卷起来: '捲起來', 朴沃圭: '朴沃圭',
    砥平里: '砥平里', 赤古里: '赤古里', 这里: '這裡', 公里: '公里',
    塔罗占卜: '塔羅占卜', 一起占塔罗: '一起占塔羅', 不占背包: '不佔背包',
    钟路: '鍾路', 圣诞: '聖誕', 鱼饵: '魚餌', 浇水: '澆水',
  };
  for (const [hans, hant] of Object.entries(cases)) assert.equal(s2t(hans), hant, hans);
});

test('word book meanings in 繁體中文', () => {
  const zht = (_, ko) => meaning('ko', [...KO, ...KO1].find((w) => w[0] === ko), 'zht');
  assert.equal(zht(KO, '할인'), '打折');
  assert.equal(zht(KO1, '할인하다'), '打折');
  assert.equal(zht(KO1, '통장'), '存摺');
  assert.equal(zht(KO, '주'), '週');
  assert.equal(zht(KO1, '매다'), '繫');
  assert.equal(zht(KO1, '마리'), '隻（量詞）');
});
