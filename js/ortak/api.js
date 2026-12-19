// Apps Script JSON API istemcisi.
// POST gövdesi text/plain gönderilir: Apps Script CORS ön kontrolünü (OPTIONS) desteklemez,
// text/plain ile tarayıcı ön kontrol yapmaz ve sunucunun cevabı okunabilir.

import { API_URL } from '../config.js';

const ZAMAN_ASIMI_MS = 20000;

async function istek(url, secenekler = {}) {
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), ZAMAN_ASIMI_MS);
  let yanit;
  try {
    yanit = await fetch(url, { ...secenekler, signal: kontrol.signal });
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'Sunucu yanıt vermedi.' : 'Sunucuya ulaşılamadı.');
  } finally {
    clearTimeout(zamanlayici);
  }
  let json;
  try { json = await yanit.json(); } catch { throw new Error('Sunucudan beklenmeyen yanıt geldi.'); }
  if (json.status !== 'ok') throw new Error(json.message || 'Sunucu hatası');
  return json;
}

export function apiGet(parametreler) {
  const qs = new URLSearchParams(parametreler).toString();
  return istek(`${API_URL}?${qs}`);
}

export function apiPost(veri) {
  return istek(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(veri),
  });
}
