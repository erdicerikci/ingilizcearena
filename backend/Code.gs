/**
 * KELİME OYUNLARI ARENASI — Backend (JSON API)
 * ------------------------------------------------------------
 * GET  ?action=words&lang=en|tr                 → kelime havuzu
 * GET  ?action=leaderboard&lang=..&mode=..      → Passaparola öğrenci liderlik tablosu
 * GET  ?action=wordgame_leaderboard&lang=..     → Kelime Oyunu liderlik tablosu
 * POST {type: 'leaderboard'|'tournament'|'wordgame_leaderboard', ...}
 *
 * Kelime sayfaları: "Kelimeler" (İngilizce), "Kelimeler_TR" (Türkçe) — aynı sütun düzeni:
 * A Word · B Level · C POS · D Çeviri · E Tanım · F Eş anlamlılar · G Zıt anlamlılar · H Örnek cümle
 * I–K Kelime ailesi · L Kategori · M Soru · N Taboo
 *
 * Dağıtım: Yürüten: Ben · Erişim: Herkes. Güncellerken: Dağıtımları yönet → Düzenle → Yeni sürüm.
 */

var SAYFA = {
  kelime: { en: 'Kelimeler', tr: 'Kelimeler_TR' },
  turnuva: 'Teacher_Turnuva',
  ogrenci: 'Student_Leaderboard',
  kelimeOyunu: 'KelimeOyunu_Leaderboard'
};
var CACHE_SN = 600;
var MAX_ISIM = 40;

// ==================== ROUTER ====================

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    var action = String(p.action || 'words').toLowerCase();
    var lang = dilKodu(p.lang);
    if (action === 'words') return json({ status: 'ok', words: kelimeler(lang), lang: lang });
    if (action === 'leaderboard') return json({ status: 'ok', leaderboard: ogrenciListesi(lang, p.mode) });
    if (action === 'wordgame_leaderboard') return json({ status: 'ok', leaderboard: kelimeOyunuListesi(lang) });
    return json({ status: 'error', message: 'Bilinmeyen işlem: ' + action });
  } catch (err) {
    console.error(err);
    return json({ status: 'error', message: 'Sunucu hatası' });
  }
}

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var tur = String(d.type || 'leaderboard').toLowerCase();
    var zaman = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Europe/Istanbul', 'yyyy-MM-dd HH:mm:ss');
    var lang = dilKodu(d.lang).toUpperCase();

    var kilit = LockService.getScriptLock();
    kilit.waitLock(10000);
    try {
      if (tur === 'tournament') {
        var pp = passaparolaDogrula(d);
        sayfaAl(SAYFA.turnuva, ['Tarih', 'Turnuva_Adi', 'Sinif', 'Ogrenci_Adi', 'Seviye', 'Mod (Timer/Rally)', 'Dogru', 'Yanlis', 'Pas', 'Sure_Sn', 'Dil'])
          .appendRow([zaman, metin(d.tournamentName || 'Genel Turnuva', 60), metin(d.className, 30), isim(d.studentName), metin(d.level, 30),
                      pp.mod, pp.dogru, pp.yanlis, pp.pas, pp.sure, lang]);
        return json({ status: 'ok', saved: 'tournament' });
      }

      if (tur === 'wordgame_leaderboard') {
        var kg = kelimeOyunuDogrula(d);
        sayfaAl(SAYFA.kelimeOyunu, ['Tarih', 'Ogrenci_Adi', 'Sinif', 'Seviye', 'Sure_Sn', 'Dogru', 'Yanlis', 'Acilan_Harf', 'Kalan_Sure_Sn', 'Puan', 'Dil'])
          .appendRow([zaman, isim(d.studentName), metin(d.className, 30), metin(d.level, 30), kg.sure, kg.dogru, kg.yanlis, kg.harf, kg.kalan, kg.puan, lang]);
        return json({ status: 'ok', saved: 'wordgame_leaderboard', score: kg.puan });
      }

      var p = passaparolaDogrula(d);
      sayfaAl(SAYFA.ogrenci, ['Tarih', 'Ogrenci_Adi', 'Sinif', 'Seviye', 'Mod (Timer/Rally)', 'Dogru', 'Yanlis', 'Pas', 'Sure_Sn', 'Puan', 'Dil'])
        .appendRow([zaman, isim(d.studentName), metin(d.className, 30), metin(d.level, 30), p.mod, p.dogru, p.yanlis, p.pas, p.sure, p.puan, lang]);
      return json({ status: 'ok', saved: 'leaderboard', score: p.puan });
    } finally {
      kilit.releaseLock();
    }
  } catch (err) {
    if (!err.kullanici) console.error(err);
    return json({ status: 'error', message: err.kullanici ? err.message : 'Sunucu hatası' });
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function hata(mesaj) {
  var e = new Error(mesaj);
  e.kullanici = true;
  return e;
}

// ==================== YARDIMCILAR ====================

function dilKodu(v) {
  return String(v || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
}

function sayfaAl(ad, basliklar) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(ad);
  if (!s) {
    s = ss.insertSheet(ad);
    s.appendRow(basliklar);
    s.getRange(1, 1, 1, basliklar.length).setFontWeight('bold');
  } else if (s.getLastColumn() < basliklar.length) {
    // Eski sayfalara yeni "Dil" sütununun başlığını ekle
    s.getRange(1, basliklar.length).setValue(basliklar[basliklar.length - 1]).setFontWeight('bold');
  }
  return s;
}

/** Sheets'e yazılacak metni temizler: HTML işaretleri ve formül başlangıcı etkisizleşir. */
function metin(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max || 60);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function isim(v) {
  var s = metin(v, MAX_ISIM);
  if (!s) throw hata('Öğrenci adı boş olamaz.');
  return s;
}

function tamSayi(v, min, max) {
  var n = Math.round(Number(v));
  if (!isFinite(n) || n < min || n > max) throw hata('Geçersiz skor verisi.');
  return n;
}

/**
 * Passaparola: puan istemciden alınmaz, burada hesaplanır.
 * Süre bonusu sadece bütün harfler bittiyse verilir.
 */
function passaparolaDogrula(d) {
  var toplam = tamSayi(d.total || 26, 5, 40);
  var dogru = tamSayi(d.correct, 0, toplam);
  var yanlis = tamSayi(d.wrong, 0, toplam);
  var pas = tamSayi(d.pass, 0, toplam);
  if (dogru + yanlis + pas !== toplam) throw hata('Geçersiz skor verisi.');
  var mod = String(d.mode) === 'Rally' ? 'Rally' : 'Timer';
  var sure = tamSayi(d.seconds, 0, 7200);
  var kalan = tamSayi(d.remainingSeconds || 0, 0, 300);
  var tamamlandi = pas === 0;
  var bonus = !tamamlandi ? 0 : (mod === 'Timer' ? kalan * 2 : Math.max(0, 300 - sure));
  return { dogru: dogru, yanlis: yanlis, pas: pas, mod: mod, sure: sure, kalan: kalan, puan: dogru * 100 + bonus };
}

/** Kelime Oyunu: puan kelime uzunluklarına bağlı olduğu için tam hesaplanamaz; sınırları kontrol edilir. */
function kelimeOyunuDogrula(d) {
  var toplam = tamSayi(d.total || 14, 1, 30);
  var dogru = tamSayi(d.correct, 0, toplam);
  var puan = tamSayi(d.score, 0, 1000 * toplam);
  if (puan > dogru * 1000) throw hata('Geçersiz skor verisi.');           // en uzun kelime 10 harf = 1000 puan
  if (d.maxScore != null && puan > Number(d.maxScore)) throw hata('Geçersiz skor verisi.');
  return {
    dogru: dogru, yanlis: toplam - dogru, puan: puan,
    sure: tamSayi(d.seconds, 0, 7200), kalan: tamSayi(d.remainingSeconds || 0, 0, 7200), harf: tamSayi(d.revealedLetters || 0, 0, 300)
  };
}

// ==================== KELİMELER ====================

function kelimeler(lang) {
  var cache = CacheService.getScriptCache();
  var anahtar = 'kelimeler_' + lang;
  var hazir = cache.get(anahtar);
  if (hazir) return JSON.parse(hazir);

  var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SAYFA.kelime[lang]);
  if (!s || s.getLastRow() < 2) return [];
  var veri = s.getRange(2, 1, s.getLastRow() - 1, 14).getValues();
  var gorulen = {};
  var liste = [];
  veri.forEach(function (r) {
    var kelime = String(r[0] || '').trim();
    if (!kelime) return;
    var anahtarKelime = kelime.toLowerCase() + '|' + String(r[2] || '').trim().toLowerCase() + '|' + String(r[4] || '').trim().toLowerCase();
    if (gorulen[anahtarKelime]) return;                 // birebir tekrar eden satırlar atlanır
    gorulen[anahtarKelime] = true;
    liste.push({
      word: kelime,
      level: String(r[1] || '').trim().toUpperCase(),
      pos: String(r[2] || '').trim(),
      tr: String(r[3] || '').trim(),
      definition: String(r[4] || '').trim(),
      synonyms: temizListe(r[5]),
      antonyms: temizListe(r[6]),
      example: String(r[7] || '').trim(),
      category: String(r[11] || '').trim(),
      questionPrompt: String(r[12] || '').trim().replace(/\bto to\b/gi, 'to'),
      taboo: String(r[13] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean)
    });
  });
  var j = JSON.stringify(liste);
  if (j.length < 95000) cache.put(anahtar, j, CACHE_SN);
  return liste;
}

function temizListe(v) {
  var s = String(v || '').trim();
  return s === '-' || s === '–' ? '' : s;
}

/** Kelime listesini değiştirdikten sonra hemen yansısın istersen editörden çalıştır. */
function onbellegiTemizle() {
  CacheService.getScriptCache().removeAll(['kelimeler_en', 'kelimeler_tr']);
}

// ==================== LİDERLİK ====================

function satirlar(ad, sutun) {
  var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ad);
  if (!s || s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, sutun).getValues();
}

function ogrenciListesi(lang, mod) {
  return satirlar(SAYFA.ogrenci, 11)
    .filter(function (r) {
      return String(r[1] || '').trim() !== ''
        && dilKodu(r[10] || 'en') === lang
        && (!mod || mod === 'all' || String(r[4]) === mod)
        && Number(r[5]) >= 0 && Number(r[5]) <= 40
        && Number(r[9]) <= Number(r[5]) * 100 + 600;            // imkânsız puanlı eski kayıtlar elenir
    })
    .map(function (r) {
      return { date: String(r[0]), studentName: String(r[1]).replace(/^'/, ''), className: String(r[2] || ''), level: String(r[3] || ''),
               mode: String(r[4] || ''), correct: Number(r[5]) || 0, wrong: Number(r[6]) || 0, pass: Number(r[7]) || 0,
               seconds: Number(r[8]) || 0, score: Number(r[9]) || 0 };
    })
    .sort(function (a, b) { return b.score - a.score || b.correct - a.correct; })
    .slice(0, 50);
}

function kelimeOyunuListesi(lang) {
  return satirlar(SAYFA.kelimeOyunu, 11)
    .filter(function (r) {
      return String(r[1] || '').trim() !== '' && dilKodu(r[10] || 'en') === lang
        && Number(r[9]) >= 0 && Number(r[9]) <= Number(r[5]) * 1000;
    })
    .map(function (r) {
      return { date: String(r[0]), studentName: String(r[1]).replace(/^'/, ''), className: String(r[2] || ''), level: String(r[3] || ''),
               seconds: Number(r[4]) || 0, correct: Number(r[5]) || 0, wrong: Number(r[6]) || 0,
               revealedLetters: Number(r[7]) || 0, remainingSeconds: Number(r[8]) || 0, score: Number(r[9]) || 0 };
    })
    .sort(function (a, b) { return b.score - a.score || b.correct - a.correct; })
    .slice(0, 50);
}

// ==================== KELİME LİSTESİ DENETİMİ ====================

/**
 * Editörden çalıştır: seçili kelime sayfasındaki sorunları O sütununa yazar.
 * (tekrar eden satır, boş soru, soruda "___" ya da "to to", Taboo'nun boş olması, tek kelime olmaması)
 */
function kelimeListesiniDenetle() { denetle_('en'); }
function turkceListeyiDenetle() { denetle_('tr'); }

function denetle_(lang) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(SAYFA.kelime[lang]);
  if (!s || s.getLastRow() < 2) throw new Error('Sayfa bulunamadı ya da boş: ' + SAYFA.kelime[lang]);
  var veri = s.getRange(2, 1, s.getLastRow() - 1, 14).getValues();
  var sayac = {};
  veri.forEach(function (r) { var k = String(r[0]).trim().toLowerCase(); sayac[k] = (sayac[k] || 0) + 1; });
  var sorunlu = 0;
  var notlar = veri.map(function (r) {
    var n = [];
    var kelime = String(r[0]).trim();
    if (!kelime) return [''];
    if (sayac[kelime.toLowerCase()] > 1) n.push('Tekrar (' + sayac[kelime.toLowerCase()] + ')');
    var soru = String(r[12] || '');
    if (!soru) n.push('Soru boş');
    if (/___/.test(soru)) n.push('Soruda ___');
    if (/\bto to\b/i.test(soru)) n.push('"to to"');
    if (!String(r[13] || '').trim()) n.push('Taboo boş');
    if (/[\s,]/.test(kelime)) n.push('Çok kelimeli (Kelime Oyunu/Tabu\'da çıkmaz)');
    if (!String(r[7] || '').trim()) n.push('Örnek cümle yok');
    if (n.length) sorunlu++;
    return [n.join(' · ')];
  });
  s.getRange(1, 15).setValue('Denetim').setFontWeight('bold');
  s.getRange(2, 15, notlar.length, 1).setValues(notlar);
  onbellegiTemizle();
  ss.toast(sorunlu + ' satırda not var (O sütunu).');
}

/** Türkçe kelime sayfasını, İngilizce sayfayla aynı başlıklarla oluşturur. */
function turkceSayfayiOlustur() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getSheetByName(SAYFA.kelime.tr)) throw new Error(SAYFA.kelime.tr + ' zaten var.');
  var s = ss.insertSheet(SAYFA.kelime.tr);
  s.appendRow(['Kelime', 'Seviye (KOLAY/ORTA/ZOR)', 'Tür (İsim/Fiil/Sıfat/Zarf)', 'İngilizcesi', 'Tanım', 'Eş anlamlılar', 'Zıt anlamlılar',
               'Örnek cümle (___ ile)', 'Aile 1', 'Aile 2', 'Aile 3', 'Kategori', 'Soru', 'Tabu (virgülle)']);
  s.getRange(1, 1, 1, 14).setFontWeight('bold');
  s.setFrozenRows(1);
  s.getRange(2, 1, 1, 14).setValues([['deniz', 'KOLAY', 'İsim', 'sea', 'Karaların arasında kalan geniş tuzlu su', '', 'kara',
    'Yazın ___ kenarında tatil yaptık.', '', '', '', 'Doğa / Coğrafya', 'Gemilerin yüzdüğü, tuzlu ve geniş su kütlesine ne denir?', 'su, dalga, gemi, plaj, mavi']]);
}
