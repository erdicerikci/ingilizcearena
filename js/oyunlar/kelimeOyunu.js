// MODÜL 2: KELİME OYUNU — 4'ten 10 harfe 14 kelime; harf al, süreyi durdur, 15 sn içinde bil.
import { state } from '../durum.js';
import { dil, temizle, tekKelimeMi, turKodu } from '../dil.js';
import { $, el, gizle, yaz, bildir, kilitli, sureYaz } from '../ortak/ui.js';
import { efekt } from '../ortak/ses.js';
import * as konusma from '../ortak/konusma.js';
import { soruMetni, ipuclariniCiz } from '../ipucu.js';
import { yedekListe } from '../kelimeler.js';
import { ekranGoster, cihazGorunumu } from '../ekran.js';
import { sonucuGonder } from '../skor.js';

const UZUNLUK_MERDIVENI = [4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10];
const IZINLI_TURLER = ['noun', 'verb', 'adj', 'adv'];
const TAHMIN_SURESI = 15;

function desteOlustur() {
  const uygun = (w) => IZINLI_TURLER.includes(turKodu(w.pos)) && tekKelimeMi(w.word);
  const havuz = state.wordBank.filter((w) => state.selectedLevels.includes(w.level) && uygun(w));
  const yedek = yedekListe().filter(uygun);
  const kullanilan = new Set();

  return UZUNLUK_MERDIVENI.map((uzunluk, idx) => {
    const kelime = (w) => temizle(w.word);
    const bos = (w) => !kullanilan.has(kelime(w));
    let adaylar = havuz.filter((w) => kelime(w).length === uzunluk && bos(w));
    // Bu uzunlukta kelime yoksa en yakın uzunluğa bak (seviye dışına çıkmadan)
    for (let fark = 1; !adaylar.length && fark <= 3; fark++) {
      adaylar = havuz.filter((w) => Math.abs(kelime(w).length - uzunluk) === fark && bos(w));
    }
    if (!adaylar.length) adaylar = yedek.filter((w) => kelime(w).length === uzunluk && bos(w));
    if (!adaylar.length) adaylar = havuz.filter(bos);
    if (!adaylar.length) adaylar = yedek.filter(bos);
    if (!adaylar.length) return null;

    const secilen = adaylar[Math.floor(Math.random() * adaylar.length)];
    const k = kelime(secilen);
    kullanilan.add(k);
    return {
      index: idx, word: k, revealedIndices: new Set(),
      maxPoints: k.length * 100, currentPoints: k.length * 100, earnedPoints: 0,
      wordData: secilen, revealedClueCount: 0, status: 'pending',
    };
  }).filter(Boolean);
}

export function baslat() {
  const ad = $('inputStudentName').value.trim();
  if (!ad) {
    bildir('Lütfen başlamadan önce öğrenci / oyuncu adını gir.', 'hata');
    $('inputStudentName').focus();
    return;
  }
  efekt('start');
  state.activeModule = 'wordgame';
  cihazGorunumu();
  state.wgDeck = desteOlustur();
  Object.assign(state, {
    wgIndex: 0, wgScore: 0, wgTotalRevealedLetters: 0, wgRemainingTime: state.wgTimerSeconds,
    wgElapsedTime: 0, wgInGuessWindow: false, wgGuessRemaining: TAHMIN_SURESI, wgActive: true,
  });
  const sinif = $('inputClassName').value.trim();
  yaz('wgHudPlayer', `${ad}${sinif ? ` (${sinif})` : ''}`);
  ekranGoster('wordGameScreen');
  hudGuncelle();
  soruyuCiz();
  anaSaatiBaslat();
}

function anaSaatiBaslat() {
  clearInterval(state.wgMainInterval);
  anaSaatiCiz();
  state.wgMainInterval = setInterval(() => {
    if (!state.wgActive || state.wgInGuessWindow) return;     // tahmin süresinde ana saat durur
    state.wgRemainingTime--;
    state.wgElapsedTime++;
    anaSaatiCiz();
    if (state.wgRemainingTime <= 0) bitir('timeout');
  }, 1000);
}

function anaSaatiCiz() {
  const sn = Math.max(0, state.wgRemainingTime);
  const e = $('wgHudTimer');
  e.textContent = sureYaz(sn);
  e.classList.toggle('danger', sn <= 20);
  e.classList.toggle('paused', state.wgInGuessWindow);
}

function hudGuncelle() {
  const toplam = state.wgDeck.length;
  yaz('wgHudQNum', `${Math.min(state.wgIndex + 1, toplam)}/${toplam}`);
  yaz('wgHudScore', state.wgScore);
  yaz('wgHudCorrect', state.wgDeck.filter((d) => d.status === 'correct').length);
  yaz('wgHudWrong', state.wgDeck.filter((d) => d.status === 'wrong').length);   // eskiden oynanmamışları da sayıyordu
}

function soruyuCiz() {
  clearInterval(state.wgGuessInterval);
  state.wgInGuessWindow = false;
  state.wgGuessRemaining = TAHMIN_SURESI;
  konusma.durdur();

  const item = state.wgDeck[state.wgIndex];
  if (!item) return bitir('completed');
  const w = item.wordData;
  const m = dil().m;

  yaz('wgLengthBadge', m.harfSayisi(item.word.length));
  yaz('wgLevelPosBadge', `${w.level} • ${w.pos || 'Word'}`);
  yaz('wgWordValue', item.currentPoints);
  yaz('wgQuestionText', soruMetni(w));
  yaz('wgProgressText', m.kelimeSirasi(state.wgIndex + 1, state.wgDeck.length));

  gizle('wgAnswerRevealBox', true);
  gizle('wgNormalActions', false);
  gizle('wgGuessWindowBox', true);
  yaz('wgGuessFeedback', '');
  $('wgGuessInput').value = '';
  gizle('wgTypingRow', true);
  $('btnWgGetLetter').disabled = item.revealedIndices.size >= item.word.length;
  $('btnWgStopTimer').disabled = false;

  kutulariCiz(item);
  ipuclariCiz(item);
  anaSaatiCiz();
}

function kutulariCiz(item) {
  const harfler = [...item.word];
  $('wgTilesRow').replaceChildren(...harfler.map((ch, i) => {
    const buyuk = dil().buyuk(ch);
    if (item.status === 'correct') return el('div', { class: 'letter-tile solved' }, buyuk);
    if (item.status === 'wrong') return el('div', { class: 'letter-tile failed' }, buyuk);
    if (item.revealedIndices.has(i)) return el('div', { class: 'letter-tile revealed' }, buyuk);
    return el('div', { class: 'letter-tile' }, '_');
  }));
}

function ipuclariCiz(item) {
  gizle('btnWgNextClue', !ipuclariniCiz('wgClueStack', item.wordData, item.revealedClueCount));
}

export function sonrakiIpucu() {
  const item = state.wgDeck[state.wgIndex];
  if (!state.wgActive || !item) return;
  item.revealedClueCount++;
  efekt('check');
  ipuclariCiz(item);
}

export function harfAl() {
  if (!state.wgActive || state.wgInGuessWindow || kilitli('wg-harf', 250)) return;
  const item = state.wgDeck[state.wgIndex];
  if (!item) return;
  const kapali = [...item.word].map((_, i) => i).filter((i) => !item.revealedIndices.has(i));
  if (!kapali.length) return;
  item.revealedIndices.add(kapali[Math.floor(Math.random() * kapali.length)]);
  state.wgTotalRevealedLetters++;
  item.currentPoints = Math.max(0, item.currentPoints - 100);
  efekt('letter');
  yaz('wgWordValue', item.currentPoints);
  $('btnWgGetLetter').disabled = item.revealedIndices.size >= item.word.length;
  kutulariCiz(item);
}

export function sureyiDurdur() {
  if (!state.wgActive || state.wgInGuessWindow) return;
  efekt('stop');
  state.wgInGuessWindow = true;
  state.wgGuessRemaining = TAHMIN_SURESI;
  anaSaatiCiz();

  $('btnWgGetLetter').disabled = true;
  $('btnWgStopTimer').disabled = true;
  gizle('wgGuessWindowBox', false);
  yaz('wgGuessCountdown', `${TAHMIN_SURESI}s`);
  yaz('wgGuessFeedback', '');
  yaz('wgHeardText', dil().m.duyulan('—'));

  const ogretmen = state.playMode === 'teacher';
  gizle('wgStudentGuessArea', ogretmen);
  gizle('wgTeacherGuessArea', !ogretmen);
  if (!ogretmen) {
    yaz('wgMicState', konusma.destekleniyor() ? dil().m.mikBasla : dil().m.mikDesteklenmiyor);
    // Mikrofon yoksa ya da tahtadaysak klavyeyi hemen aç
    const klavyeAcik = state.deviceMode !== 'mobile' || !konusma.destekleniyor();
    gizle('wgTypingRow', !klavyeAcik);
    if (klavyeAcik) setTimeout(() => $('wgGuessInput').focus(), 50);
  }

  clearInterval(state.wgGuessInterval);
  state.wgGuessInterval = setInterval(() => {
    if (!state.wgActive || !state.wgInGuessWindow) return;
    state.wgGuessRemaining--;
    yaz('wgGuessCountdown', `${Math.max(0, state.wgGuessRemaining)}s`);
    if (state.wgGuessRemaining <= 0) {
      clearInterval(state.wgGuessInterval);
      sonuclandir(false);
    }
  }, 1000);
}

export function klavyeAcKapa() {
  const satir = $('wgTypingRow');
  const kapali = satir.classList.contains('hidden');
  satir.classList.toggle('hidden', !kapali);
  if (kapali) setTimeout(() => $('wgGuessInput').focus(), 50);
}

export function yaziylaTahmin() {
  if (!state.wgActive || !state.wgInGuessWindow) return;
  const girdi = $('wgGuessInput');
  const tahmin = temizle(girdi.value);
  if (!tahmin) return;
  const item = state.wgDeck[state.wgIndex];
  if (tahmin === item.word) return sonuclandir(true);
  efekt('wrong');
  const fb = $('wgGuessFeedback');
  fb.style.color = 'var(--red)';
  fb.textContent = dil().m.tekrarDene(dil().buyuk(tahmin));
  girdi.value = '';
  girdi.focus();
}

export function basKonus() {
  if (!state.wgActive || !state.wgInGuessWindow || state.playMode !== 'student') return;
  if (konusma.dinliyorMu()) {
    konusma.durdur();
    yaz('wgMicState', dil().m.mikDurdu);
    return;
  }
  const btn = $('btnWgPtt');
  const basladi = konusma.dinle({
    durum: (m) => yaz('wgMicState', m),
    basladi: () => { btn.classList.add('listening'); btn.textContent = dil().m.dinleBtn; $('wgMicDot').classList.add('listening'); },
    bitti: () => { btn.classList.remove('listening'); btn.textContent = dil().m.bas; $('wgMicDot').classList.remove('listening'); },
    sonuc: (kelimeler, ham) => {
      if (!state.wgActive || !state.wgInGuessWindow) return;
      yaz('wgHeardText', dil().m.duyulan(`"${ham}"`));
      const item = state.wgDeck[state.wgIndex];
      if (item && konusma.eslesiyorMu(kelimeler, item.word)) return sonuclandir(true);
      const fb = $('wgGuessFeedback');
      fb.style.color = 'var(--orange)';
      fb.textContent = dil().m.eslesmedi;
    },
  });
  if (!basladi) gizle('wgTypingRow', false);
}

export function cevabiGoster() {
  const item = state.wgDeck[state.wgIndex];
  if (!item) return;
  efekt('check');
  gizle('wgAnswerRevealBox', false);
  yaz('wgRevealedWord', dil().buyuk(item.word));
  yaz('wgRevealedTr', item.wordData.tr || '');
}

export function sonuclandir(dogru) {
  if (!state.wgActive || !state.wgInGuessWindow) return;   // çift tıklama: ikinci çağrı puanı tekrar eklemesin
  clearInterval(state.wgGuessInterval);
  konusma.durdur();
  state.wgInGuessWindow = false;
  const item = state.wgDeck[state.wgIndex];
  if (!item) return;
  const m = dil().m;
  const fb = $('wgGuessFeedback');

  if (dogru) {
    item.status = 'correct';
    item.earnedPoints = item.currentPoints;
    state.wgScore += item.earnedPoints;
    efekt('correct');
    fb.style.color = 'var(--green)';
    fb.textContent = m.dogruPuan(item.earnedPoints, dil().buyuk(item.word));
  } else {
    item.status = 'wrong';
    item.earnedPoints = 0;
    efekt('wrong');
    fb.style.color = 'var(--red)';
    fb.textContent = m.yanlisCevap(dil().buyuk(item.word));
  }
  // Sonuç butonlarını kilitle, bir sonraki kelimeye geçilene kadar
  document.querySelectorAll('#wgTeacherGuessArea button, #wgStudentGuessArea button').forEach((b) => { b.disabled = true; });
  kutulariCiz(item);
  hudGuncelle();
  anaSaatiCiz();

  const idx = state.wgIndex;
  setTimeout(() => {
    document.querySelectorAll('#wgTeacherGuessArea button, #wgStudentGuessArea button').forEach((b) => { b.disabled = false; });
    if (!state.wgActive || state.wgIndex !== idx) return;
    if (state.wgIndex + 1 < state.wgDeck.length) {
      state.wgIndex++;
      hudGuncelle();
      soruyuCiz();
    } else bitir('completed');
  }, 1050);
}

export function bitir(neden) {
  if (!state.wgActive) return;
  state.wgActive = false;
  state.wgInGuessWindow = false;
  clearInterval(state.wgMainInterval);
  clearInterval(state.wgGuessInterval);
  konusma.durdur();
  efekt('finish');

  const dogru = state.wgDeck.filter((d) => d.status === 'correct').length;
  const yanlis = state.wgDeck.length - dogru;
  const ad = $('inputStudentName').value.trim();
  const sinif = $('inputClassName').value.trim();
  const seviye = state.selectedLevels.join(',');
  const kalan = Math.max(0, state.wgRemainingTime);

  yaz('endTitle', neden === 'timeout' ? '⏰ Süre Doldu!' : '🏁 Kelime Oyunu Tamamlandı');
  yaz('endSubtitle', `${ad}${sinif ? ` (${sinif})` : ''} • Seviye: ${seviye} • Puan: ${state.wgScore}`);
  const kutu = (deger, etiket, renk) => el('div', { class: 'sum-box' }, el('strong', { style: `color:var(--${renk})` }, deger), el('span', {}, etiket));
  $('endSummaryGrid').replaceChildren(
    kutu(state.wgScore, 'Toplam Puan', 'accent'), kutu(dogru, 'Doğru', 'green'),
    kutu(yanlis, 'Yanlış / Boş', 'red'), kutu(state.wgTotalRevealedLetters, 'Açılan Harf', 'orange'));

  $('reviewTableHead').replaceChildren(el('tr', {}, ['#', 'Harf', 'Kelime', 'Açık Harf', 'Puan', 'Durum'].map((b) => el('th', {}, b))));
  $('reviewTableBody').replaceChildren(...state.wgDeck.map((item, i) => {
    const ok = item.status === 'correct';
    const durum = ok ? 'Doğru' : item.status === 'wrong' ? 'Yanlış' : 'Oynanmadı';
    return el('tr', {},
      el('td', {}, i + 1), el('td', {}, item.word.length),
      el('td', {}, el('strong', {}, dil().buyuk(item.word))),
      el('td', {}, item.revealedIndices.size), el('td', {}, el('strong', {}, item.earnedPoints)),
      el('td', {}, el('span', { class: `status-dot ${ok ? 'st-correct' : item.status === 'wrong' ? 'st-wrong' : 'st-pass'}` }, durum)));
  }));
  gizle('btnNextTournamentStudent', true);
  gizle('btnFinishTournament', true);
  gizle('tournamentBoardBox', true);

  ekranGoster('endScreen');
  sonucuGonder({
    type: 'wordgame_leaderboard', studentName: ad, className: sinif, level: seviye,
    seconds: Math.max(1, state.wgElapsedTime), correct: dogru, wrong: yanlis,
    revealedLetters: state.wgTotalRevealedLetters, remainingSeconds: kalan, score: state.wgScore,
    total: state.wgDeck.length, maxScore: state.wgDeck.reduce((t, d) => t + d.maxPoints, 0),
  });
}
