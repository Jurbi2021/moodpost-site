import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarSitemap } from './sitemap.ts';

test('o sitemap tem a página inicial e a privacidade, no domínio', () => {
  const xml = montarSitemap('https://moodpost.com.br');
  assert.match(xml, /<loc>https:\/\/moodpost\.com\.br\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/moodpost\.com\.br\/privacidade\/<\/loc>/);
  assert.doesNotMatch(xml, /404|workers\.dev/);
  assert.equal((xml.match(/<url>/g) ?? []).length, 2);
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
});
