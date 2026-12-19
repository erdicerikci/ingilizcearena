// Dil paketleri: oyun mantığı dilden bağımsızdır; dile özgü her şey burada.
// Yeni bir dil eklemek = bu dosyaya bir paket + tabloda bir kelime sayfası.

const TR_HARITA = { 'â': 'a', 'î': 'i', 'û': 'u', 'Â': 'A', 'Î': 'İ', 'Û': 'U' };

export const DILLER = {
  en: {
    kod: 'en',
    bayrak: '🇬🇧',
    ad: 'English',
    konusmaDili: 'en-US',
    alfabe: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    icindeHarfler: ['Q', 'X', 'Z'],            // bu harfler "içinde geçer" kuralıyla sorulur
    harfRegex: /[^a-z]/g,
    seviyeler: [
      { kod: 'A1', ad: 'A1' }, { kod: 'A2', ad: 'A2' }, { kod: 'B1', ad: 'B1' }, { kod: 'B2', ad: 'B2' },
    ],
    pasKelimeleri: ['pass', 'pas'],
    kucuk: (s) => String(s ?? '').toLowerCase(),
    buyuk: (s) => String(s ?? '').toUpperCase(),
    m: {
      baslar: (h) => `STARTS WITH "${h}"`,
      icinde: (h) => `CONTAINS "${h}"`,
      ipucu: { synant: 'Synonym / Antonym', definition: 'English Definition', ceviri: 'Türkçe Anlam', example: 'Example Sentence' },
      es: 'Synonym', zit: 'Antonym', esYok: '(No synonym/antonym recorded)',
      soruTanim: (t) => `Which word means ${t}?`,
      soruCeviri: (t) => `What is the English word for "${t}"?`,
      // Kelime Oyunu ekranı
      harfSayisi: (n) => `${n} LETTERS`,
      kelimeSirasi: (i, n) => `Word ${i} of ${n}`,
      dogruPuan: (p, w) => `✓ Correct! +${p} pts (${w})`,
      yanlisCevap: (w) => `✕ Time up / Wrong! Answer: ${w}`,
      tekrarDene: (g) => `"${g}" — Try again!`,
      eslesmedi: 'Not a match yet — try again!',
      duyulan: (t) => `Heard: ${t}`,
      dinleniyor: '🎙️ Listening... Say the word',
      mikBasla: 'Press Push to Talk to answer',
      mikDurdu: 'Mic stopped — press Push to Talk',
      mikTekrar: 'Press Push to Talk to try again',
      mikSesYok: 'No speech heard — press Push to Talk again',
      mikHata: (e) => `Mic notice (${e}) — press Push to Talk again`,
      mikDesteklenmiyor: 'Speech recognition is not supported in this browser. Use the keyboard.',
      bas: '🎙️ Push to Talk', dinleBtn: '🛑 LISTENING...',
    },
    t: {
      wgSoru: 'Clue / Question', wgCevap: 'Answer', wgDeger: 'Value', wgPuan: 'pts',
      wgHarfAl: '🔤 Get Letter', wgDurdur: '⏸️ Stop Timer', wgPencere: '⏱️ Guess Window (15s)',
      wgKlavye: '⌨️ Keyboard', wgYaz: 'Type word...', wgGonder: 'Send', wgKontrol: '👁️ Check Answer',
      wgDogru: '✓ Correct', wgYanlis: '✕ Wrong', wgEkIpucu: 'Extra Hints', wgSonrakiIpucu: '💡 Show Next Hint',
      wgBitir: 'Finish', wgSoruNo: 'Q', wgPts: 'PTS',
    },
  },

  tr: {
    kod: 'tr',
    bayrak: '🇹🇷',
    ad: 'Türkçe',
    konusmaDili: 'tr-TR',
    alfabe: 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split(''),
    icindeHarfler: ['Ğ'],                       // Türkçede Ğ ile başlayan kelime yok
    harfRegex: /[^a-zçğıöşü]/g,
    seviyeler: [
      { kod: 'KOLAY', ad: 'Kolay' }, { kod: 'ORTA', ad: 'Orta' }, { kod: 'ZOR', ad: 'Zor' },
    ],
    pasKelimeleri: ['pas', 'geç', 'geçiyorum'],
    kucuk: (s) => String(s ?? '').replace(/[ÂÎÛâîû]/g, (c) => TR_HARITA[c]).replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase(),
    buyuk: (s) => String(s ?? '').replace(/[ÂÎÛâîû]/g, (c) => TR_HARITA[c]).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase(),
    m: {
      baslar: (h) => `"${h}" İLE BAŞLAR`,
      icinde: (h) => `İÇİNDE "${h}" VAR`,
      ipucu: { synant: 'Eş / Zıt Anlam', definition: 'Tanım', ceviri: 'İngilizcesi', example: 'Örnek Cümle' },
      es: 'Eş anlamlı', zit: 'Zıt anlamlı', esYok: '(Eş/zıt anlam kaydı yok)',
      soruTanim: (t) => `"${t}" anlamına gelen kelime nedir?`,
      soruCeviri: (t) => `İngilizcesi "${t}" olan kelime nedir?`,
      harfSayisi: (n) => `${n} HARF`,
      kelimeSirasi: (i, n) => `Kelime ${i} / ${n}`,
      dogruPuan: (p, w) => `✓ Doğru! +${p} puan (${w})`,
      yanlisCevap: (w) => `✕ Süre doldu / Yanlış! Cevap: ${w}`,
      tekrarDene: (g) => `"${g}" — Tekrar dene!`,
      eslesmedi: 'Henüz eşleşmedi — tekrar dene!',
      duyulan: (t) => `Algılanan: ${t}`,
      dinleniyor: '🎙️ Dinleniyor... Kelimeyi söyle',
      mikBasla: 'Cevap için BAS & KONUŞ butonuna bas',
      mikDurdu: 'Mikrofon kapatıldı — tekrar konuşmak için bas',
      mikTekrar: 'Algılama bitti — tekrar konuşmak için bas',
      mikSesYok: 'Ses duyulmadı — tekrar BAS & KONUŞ yap',
      mikHata: (e) => `Mikrofon uyarısı (${e}) — tekrar dene`,
      mikDesteklenmiyor: 'Bu tarayıcı konuşma tanımayı desteklemiyor. Klavyeyi kullan.',
      bas: '🎙️ BAS & KONUŞ', dinleBtn: '🛑 DİNLENİYOR...',
    },
    t: {
      wgSoru: 'Soru', wgCevap: 'Cevap', wgDeger: 'Değer', wgPuan: 'puan',
      wgHarfAl: '🔤 Harf Al', wgDurdur: '⏸️ Süreyi Durdur', wgPencere: '⏱️ Tahmin Süresi (15 sn)',
      wgKlavye: '⌨️ Klavye', wgYaz: 'Kelimeyi yaz...', wgGonder: 'Gönder', wgKontrol: '👁️ Cevabı Gör',
      wgDogru: '✓ Doğru', wgYanlis: '✕ Yanlış', wgEkIpucu: 'Ek İpuçları', wgSonrakiIpucu: '💡 Sonraki İpucu',
      wgBitir: 'Bitir', wgSoruNo: 'S', wgPts: 'PUAN',
    },
  },
};

let aktif = DILLER.en;

export const dil = () => aktif;

export function dilSec(kod) {
  aktif = DILLER[kod] || DILLER.en;
  document.documentElement.lang = aktif.kod;
  // data-t="anahtar" taşıyan sabit yazılar
  document.querySelectorAll('[data-t]').forEach((e) => {
    const metin = aktif.t[e.dataset.t];
    if (metin == null) return;
    if (e.tagName === 'INPUT') e.placeholder = metin;
    else e.textContent = metin;
  });
  return aktif;
}

/** Karşılaştırma için: küçük harf + harf dışı her şey silinir. ("a, an" → "aan") */
export const temizle = (s) => aktif.kucuk(s).replace(aktif.harfRegex, '');

/** Tek kelime mi? (boşluk, tire, virgül yok) */
export const tekKelimeMi = (s) => {
  const k = aktif.kucuk(String(s ?? '').trim());
  return k.length > 0 && k.replace(aktif.harfRegex, '') === k;
};

/** Konuşma/yazı girdisini kelimelere böler. */
export const kelimelereBol = (s) =>
  aktif.kucuk(s).replace(aktif.harfRegex, ' ').split(/\s+/).filter(Boolean);

// Kelime türü (POS) — tabloda "Noun", "noun", "İsim", "n" gibi farklı yazımlar olabilir.
const TUR = {
  noun: 'noun', n: 'noun', isim: 'noun', ad: 'noun',
  verb: 'verb', v: 'verb', fiil: 'verb', eylem: 'verb',
  adj: 'adj', adjective: 'adj', 'sıfat': 'adj', sifat: 'adj', 'sıfat ': 'adj',
  adv: 'adv', adverb: 'adv', zarf: 'adv', 'belirteç': 'adv',
};
export const turKodu = (pos) => TUR[String(pos ?? '').trim().toLocaleLowerCase('tr')] || String(pos ?? '').trim().toLowerCase();
