// Soru metni ve ipuçları (Passaparola ve Kelime Oyunu ortak kullanır).
import { state } from './durum.js';
import { dil } from './dil.js';
import { el } from './ortak/ui.js';

export function soruMetni(w) {
  const m = dil().m;
  let metin = String(w.questionPrompt || '').trim();
  if (!metin) {
    const tanim = String(w.definition || '').replace(/\.$/, '').trim();
    if (tanim) return m.soruTanim(dil().kod === 'en' ? tanim.charAt(0).toLowerCase() + tanim.slice(1) : tanim);
    return m.soruCeviri(w.tr || '');
  }
  if (dil().kod === 'en') {
    // "Which A1 noun means…" → "Which means…" (cevabın türünü/seviyesini ele vermesin)
    metin = metin.replace(/\b(Which|What)\s+(A1|A2|B1|B2)\s+(noun|verb|adjective|adverb|preposition|conjunction|pronoun|determiner|article|word)\s+/gi, '$1 ');
    metin = metin.replace(/\b(Which|What)\s+(noun|verb|adjective|adverb|preposition|conjunction|pronoun|determiner|article|word)\s+/gi, '$1 ');
    metin = metin.replace(/\bto to\b/gi, 'to');      // tablodaki yaygın yazım hatası
  }
  return metin.replace(/\s+/g, ' ').trim();
}

/** Örnek cümlede cevap açıkça geçiyorsa gizle. */
function ornekCumle(w) {
  let c = String(w.example || '').trim().replace(/^["“]|["”]$/g, '');
  if (!c) return '';
  const kelime = String(w.word || '').trim();
  if (kelime && !c.includes('___')) {
    const kacis = kelime.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    c = c.replace(new RegExp(kacis, 'gi'), '___');
  }
  return c;
}

function ipucuMetni(id, w) {
  const m = dil().m;
  if (id === 'synant') {
    const p = [];
    if (w.synonyms) p.push(`${m.es}: ${w.synonyms}`);
    if (w.antonyms) p.push(`${m.zit}: ${w.antonyms}`);
    return p.length ? p.join(' | ') : m.esYok;
  }
  if (id === 'definition') return w.definition || '—';
  if (id === 'example') return ornekCumle(w) || '—';
  if (id === 'ceviri') return w.tr || '—';
  return '—';
}

export const aktifIpuclari = () => state.hintOrder.filter((h) => h.enabled);

/** Açılmış ipuçlarını kutu olarak çizer; daha açılacak ipucu var mı döndürür. */
export function ipuclariniCiz(kapId, w, acikSayisi) {
  const aktif = aktifIpuclari();
  const kap = document.getElementById(kapId);
  kap.replaceChildren(...aktif.slice(0, acikSayisi).map((h) =>
    el('div', { class: 'clue-box' }, el('small', {}, dil().m.ipucu[h.id]), el('p', {}, ipucuMetni(h.id, w)))));
  return acikSayisi < aktif.length;
}
