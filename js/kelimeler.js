// Kelime havuzu: sunucudan yükle, cihazda önbellekle, olmazsa yerleşik listeye düş.
import { state } from './durum.js';
import { apiGet } from './ortak/api.js';
import { $, depo } from './ortak/ui.js';
import { YEDEK_EN } from './veri/yedek-en.js';
import { YEDEK_TR } from './veri/yedek-tr.js';

const YEDEK = { en: YEDEK_EN, tr: YEDEK_TR };
const onbellekAnahtari = (kod) => `arena_kelimeler_${kod}`;
let yuklemeNo = 0;

export const yedekListe = () => YEDEK[state.dil] || YEDEK_EN;

function rozet(metin, tur) {
  const b = $('dbStatusBadge');
  if (!b) return;
  b.textContent = metin;
  b.className = `db-badge db-${tur}`;
}

/** Sunucudan gelen satırı oyunların beklediği biçime getirir. */
function duzenle(w) {
  const taboo = Array.isArray(w.taboo) ? w.taboo
    : String(w.taboo || '').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    word: String(w.word || '').trim(),
    level: String(w.level || '').trim().toUpperCase(),
    pos: String(w.pos || '').trim(),
    tr: String(w.tr || '').trim(),
    definition: String(w.definition || '').trim(),
    synonyms: String(w.synonyms || '').trim(),
    antonyms: String(w.antonyms || '').trim(),
    example: String(w.example || '').trim(),
    category: String(w.category || '').trim(),
    questionPrompt: String(w.questionPrompt || '').trim(),
    taboo,
  };
}

export async function kelimeleriYukle() {
  const kod = state.dil;
  const no = ++yuklemeNo;

  const onbellek = depo.al(onbellekAnahtari(kod), null);
  if (onbellek?.words?.length) {
    state.wordBank = onbellek.words;
    state.wordBankSource = 'onbellek';
    rozet(`✓ ${onbellek.words.length} kelime hazır · güncelleniyor…`, 'ok');
  } else {
    state.wordBank = yedekListe().map(duzenle);
    state.wordBankSource = 'yerlesik';
    rozet('Kelime havuzu yükleniyor…', 'bekle');
  }

  try {
    const r = await apiGet({ action: 'words', lang: kod });
    if (no !== yuklemeNo) return;                    // bu arada dil değişti
    const kelimeler = (r.words || []).map(duzenle).filter((w) => w.word);
    if (!kelimeler.length) throw new Error('bos');
    state.wordBank = kelimeler;
    state.wordBankSource = 'sunucu';
    depo.koy(onbellekAnahtari(kod), { words: kelimeler, zaman: Date.now() });
    rozet(`✓ ${kelimeler.length} kelime hazır`, 'ok');
  } catch (e) {
    if (no !== yuklemeNo) return;
    if (state.wordBankSource === 'onbellek') {
      rozet(`✓ ${state.wordBank.length} kelime (cihazdaki kayıttan) · sunucuya ulaşılamadı`, 'uyari');
    } else {
      const neden = e.message === 'bos'
        ? (kod === 'tr' ? 'Kelimeler_TR sayfası boş ya da yok' : 'kelime sayfası boş')
        : 'sunucuya ulaşılamadı';
      rozet(`⚠ ${neden} — ${state.wordBank.length} örnek kelimeyle oynanıyor`, 'uyari');
    }
  }
}
