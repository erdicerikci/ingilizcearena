// MODÜL 1: PASSAPAROLA — harf çemberinde zamana karşı kelime yarışı.
import { state } from '../durum.js';
import { dil, temizle } from '../dil.js';
import { $, el, gizle, yaz, bildir, kilitli, sureYaz } from '../ortak/ui.js';
import { efekt } from '../ortak/ses.js';
import * as konusma from '../ortak/konusma.js';
import { soruMetni, ipuclariniCiz } from '../ipucu.js';
import { yedekListe } from '../kelimeler.js';
import { ekranGoster, cihazGorunumu } from '../ekran.js';
import { sonucuGonder } from '../skor.js';

/** "a, an" gibi girişler için kabul edilen tüm yazımlar. */
const yazimlar = (w) => String(w.word || '').split(/[,/]/).map((s) => s.trim()).filter(Boolean);

function harfeUyar(w, harf, icinde) {
  const h = dil().kucuk(harf);
  return yazimlar(w).some((y) => {
    const k = dil().kucuk(y);
    return icinde ? k.includes(h) : k.startsWith(h);
  });
}

function desteOlustur() {
  const seviyeler = state.selectedLevels;
  const havuz = state.wordBank.filter((w) => seviyeler.includes(w.level));
  const yedek = yedekListe().filter((w) => seviyeler.includes(String(w.level).toUpperCase()));
  const kullanilan = new Set();
  const deste = [];

  dil().alfabe.forEach((harf) => {
    const icinde = dil().icindeHarfler.includes(harf);
    const uyan = (w) => harfeUyar(w, harf, icinde);
    let adaylar = havuz.filter(uyan);
    if (!adaylar.length) adaylar = yedek.filter(uyan);
    if (!adaylar.length) return;          // bu harfe uygun kelime yok: harf çemberden çıkarılır (eskiden alakasız kelime soruluyordu)

    const anahtar = (w) => temizle(w.word);
    let taze = adaylar.filter((w) => !kullanilan.has(anahtar(w)) && !(state.isTournament && state.usedTournamentWords.has(anahtar(w))));
    if (!taze.length && state.isTournament) {
      adaylar.forEach((w) => state.usedTournamentWords.delete(anahtar(w)));
      taze = adaylar.filter((w) => !kullanilan.has(anahtar(w)));
    }
    const secilen = (taze.length ? taze : adaylar)[Math.floor(Math.random() * (taze.length || adaylar.length))];
    kullanilan.add(anahtar(secilen));
    if (state.isTournament) state.usedTournamentWords.add(anahtar(secilen));

    deste.push({ letter: harf, contains: icinde, wordData: secilen, status: 'pending' });
  });
  return deste;
}

const kuralMetni = (item) => (item.contains ? dil().m.icinde(item.letter) : dil().m.baslar(item.letter));

export function baslat() {
  const ad = $('inputStudentName').value.trim();
  if (!ad) {
    bildir('Lütfen başlamadan önce öğrenci / oyuncu adını gir.', 'hata');
    $('inputStudentName').focus();
    return;
  }

  efekt('start');
  state.activeModule = 'passaparola';
  cihazGorunumu();
  state.deck = desteOlustur();
  if (state.deck.length < 5) {
    bildir('Seçilen seviyede yeterli kelime yok. Başka bir seviye seç.', 'hata');
    return;
  }
  const eksik = dil().alfabe.length - state.deck.length;
  if (eksik > 0) bildir(`${eksik} harf için uygun kelime bulunamadı, o harfler çemberde yok.`, 'bilgi', 4500);

  yaz('tournamentPoolInfo', `Turnuva havuzu: ${state.usedTournamentWords.size} kelime`);
  Object.assign(state, {
    currentIndex: 0, revealedClueCount: 0, answerRevealed: false, passCancelledForCurrent: false,
    history: [], gameActive: true, inPassRound: false, remainingTime: state.timerSeconds, elapsedTime: 0,
  });

  const sinif = $('inputClassName').value.trim();
  yaz('hudPlayerInfo', `${ad}${sinif ? ` (${sinif})` : ''}`);

  const ogretmen = state.playMode === 'teacher';
  gizle('teacherControls', !ogretmen);
  gizle('studentControls', ogretmen);

  ekranGoster('gameScreen');
  cemberiCiz();
  hudGuncelle();
  soruyuCiz(false);          // ilk soruda animasyon yok: önceki oyunun sorusu bir an bile görünmesin
  saatiBaslat();
}

export function cemberiCiz() {
  const cember = $('wheelBox');
  cember.querySelectorAll('.letter-node').forEach((n) => n.remove());
  const boyut = cember.offsetWidth || (state.deviceMode === 'mobile' ? 265 : 500);
  const n = state.deck.length;
  const dugum = state.deviceMode === 'mobile' ? (n > 26 ? 22 : 24) : (n > 26 ? 35 : 38);
  const yaricap = boyut * 0.42;
  const merkez = boyut / 2;

  state.deck.forEach((item, i) => {
    const aci = (i / n) * 2 * Math.PI - Math.PI / 2;
    const d = el('div', { class: `letter-node ${item.status !== 'pending' ? item.status : ''} ${i === state.currentIndex ? 'active' : ''}` }, item.letter);
    Object.assign(d.style, {
      width: `${dugum}px`, height: `${dugum}px`,
      fontSize: state.deviceMode === 'mobile' ? '0.68rem' : '0.92rem',
      left: `${merkez + yaricap * Math.cos(aci) - dugum / 2}px`,
      top: `${merkez + yaricap * Math.sin(aci) - dugum / 2}px`,
    });
    cember.appendChild(d);
  });

  const aktif = state.deck[state.currentIndex];
  if (aktif) {
    yaz('centerLetter', aktif.letter);
    yaz('centerRule', kuralMetni(aktif));
  }
}

function cevapAlaniniGuncelle() {
  const item = state.deck[state.currentIndex];
  if (!item) return;
  $('btnPassAnswer').disabled = state.passCancelledForCurrent;
  const acik = state.playMode === 'teacher' && state.answerRevealed;
  gizle('answerRevealBox', !acik);
  const btn = $('btnCheckAnswer');
  btn.classList.toggle('revealed', acik);
  if (acik) {
    yaz('revealedWordText', item.wordData.word);
    yaz('revealedTrText', item.wordData.tr || '');
    btn.textContent = '✓ Cevap Açıldı (Pas İptal)';
  } else {
    btn.textContent = '👁️ CHECK (Cevabı Gör & Pası İptal Et)';
  }
}

function icerigiDoldur(item) {
  const w = item.wordData;
  yaz('qRuleBadge', kuralMetni(item));
  yaz('qLevelBadge', `${w.level} • ${w.pos || 'Word'}`);
  yaz('mainQuestionText', soruMetni(w));
  cevapAlaniniGuncelle();
  const dahaVar = ipuclariniCiz('clueStack', w, state.revealedClueCount);
  gizle('btnNextClue', !dahaVar);
}

function soruyuCiz(animasyon = false) {
  const item = state.deck[state.currentIndex];
  if (!item) return;
  const panel = $('questionPanel');
  const doldur = () => {
    icerigiDoldur(item);
    panel.classList.remove('folding');
    if (state.playMode === 'student' && state.gameActive) mikrofonuSifirla();
  };
  if (animasyon) {
    panel.classList.add('folding');
    requestAnimationFrame(() => setTimeout(doldur, 110));
  } else doldur();
}

export function cevabiGoster() {
  if (!state.gameActive) return;
  state.answerRevealed = true;
  state.passCancelledForCurrent = true;
  efekt('check');
  cevapAlaniniGuncelle();
}

export function sonrakiIpucu() {
  if (!state.gameActive) return;
  state.revealedClueCount++;
  efekt('check');
  icerigiDoldur(state.deck[state.currentIndex]);
}

export function isaretle(sonuc) {
  if (!state.gameActive) return;
  if (sonuc === 'pass' && state.passCancelledForCurrent) return;
  if (kilitli('pp-isaret')) return;               // çift tıklama bir harfi atlatmasın

  konusma.durdur();
  efekt(sonuc);
  const idx = state.currentIndex;
  state.history.push({ index: idx, prevStatus: state.deck[idx].status });
  state.deck[idx].status = sonuc;
  hudGuncelle();
  cemberiCiz();
  setTimeout(() => {
    if (state.gameActive && state.currentIndex === idx) siradaki();
  }, 150);
}

export function geriAl() {
  if (!state.gameActive || !state.history.length) return;
  const son = state.history.pop();
  state.deck[son.index].status = son.prevStatus;
  Object.assign(state, { currentIndex: son.index, revealedClueCount: 0, answerRevealed: false, passCancelledForCurrent: false });
  hudGuncelle();
  cemberiCiz();
  soruyuCiz(true);
}

function siradaki() {
  state.answerRevealed = false;
  state.passCancelledForCurrent = false;

  const sonrakiBekleyen = state.deck.findIndex((d, i) => i > state.currentIndex && d.status === 'pending');
  if (sonrakiBekleyen !== -1) return gec(sonrakiBekleyen);

  const paslar = state.deck.filter((d) => d.status === 'pass');
  const bekleyenVar = state.deck.some((d) => d.status === 'pending');
  if (paslar.length || bekleyenVar) {
    if (state.passFlow === 'manual' && !bekleyenVar && !state.inPassRound) {
      state.inPassRound = true;
      yaz('remainingPassCount', paslar.length);
      ekranGoster('passPromptScreen');
      return;
    }
    let sonraki = state.deck.findIndex((d, i) => i > state.currentIndex && (d.status === 'pass' || d.status === 'pending'));
    if (sonraki === -1) sonraki = state.deck.findIndex((d) => d.status === 'pass' || d.status === 'pending');
    return gec(sonraki);
  }
  bitir('completed');
}

function gec(idx) {
  state.currentIndex = idx;
  state.revealedClueCount = 0;
  cemberiCiz();
  soruyuCiz(true);
}

export function pasTurunaDevam() {
  ekranGoster('gameScreen');
  const ilk = state.deck.findIndex((d) => d.status === 'pass');
  if (ilk !== -1) gec(ilk);
}

function hudGuncelle() {
  const say = (s) => state.deck.filter((d) => d.status === s).length;
  yaz('hudCorrect', say('correct'));
  yaz('hudWrong', say('wrong'));
  yaz('hudPass', say('pass'));
}

function saatiBaslat() {
  clearInterval(state.timerInterval);
  saatiCiz();
  state.timerInterval = setInterval(() => {
    if (!state.gameActive) return;
    state.elapsedTime++;
    if (state.timeMode === 'timer') state.remainingTime--;
    saatiCiz();
    if (state.timeMode === 'timer' && state.remainingTime <= 0) bitir('timeout');
  }, 1000);
}

function saatiCiz() {
  const sn = state.timeMode === 'timer' ? Math.max(0, state.remainingTime) : state.elapsedTime;
  const e = $('hudTimer');
  e.textContent = sureYaz(sn);
  e.classList.toggle('danger', state.timeMode === 'timer' && sn <= 15);
}

// ==================== ÖĞRENCİ: MİKROFON VE KLAVYE ====================

function mikrofonuSifirla() {
  konusma.durdur();
  yaz('micStateText', dil().m.mikBasla);
  yaz('heardTranscript', dil().m.duyulan('—'));
  $('ppGuessInput').value = '';
  yaz('ppGuessFeedback', '');
}

function dogruMu(kelimeler) {
  return yazimlar(state.deck[state.currentIndex].wordData).some((y) => konusma.eslesiyorMu(kelimeler, temizle(y)));
}

export function basKonus() {
  if (!state.gameActive || state.playMode !== 'student') return;
  if (konusma.dinliyorMu()) {
    konusma.durdur();
    yaz('micStateText', dil().m.mikDurdu);
    return;
  }
  const btn = $('btnPushToTalk');
  konusma.dinle({
    durum: (m) => yaz('micStateText', m),
    basladi: () => { btn.classList.add('listening'); btn.textContent = dil().m.dinleBtn; $('micWaveDot').classList.add('listening'); },
    bitti: () => { btn.classList.remove('listening'); btn.textContent = dil().m.bas; $('micWaveDot').classList.remove('listening'); },
    sonuc: (kelimeler, ham) => {
      if (!state.gameActive) return;
      yaz('heardTranscript', dil().m.duyulan(`"${ham}"`));
      if (kelimeler.some((k) => dil().pasKelimeleri.includes(k))) return isaretle('pass');
      if (dogruMu(kelimeler)) isaretle('correct');
    },
  });
}

export function yaziylaCevap() {
  if (!state.gameActive || state.playMode !== 'student') return;
  const girdi = $('ppGuessInput');
  const tahmin = girdi.value.trim();
  if (!tahmin) return;
  if (dogruMu([temizle(tahmin)])) {
    isaretle('correct');
  } else {
    efekt('wrong');
    yaz('ppGuessFeedback', dil().m.tekrarDene(dil().buyuk(tahmin)));
    girdi.select();
  }
}

// ==================== BİTİŞ ====================

export function bitir(neden) {
  if (!state.gameActive) return;
  state.gameActive = false;
  state.inPassRound = false;
  clearInterval(state.timerInterval);
  konusma.durdur();
  efekt('finish');

  const say = (s) => state.deck.filter((d) => d.status === s).length;
  const dogru = say('correct');
  const yanlis = say('wrong');
  const pas = state.deck.length - dogru - yanlis;
  const tamamlandi = pas === 0;

  const ad = $('inputStudentName').value.trim();
  const sinif = $('inputClassName').value.trim();
  const seviye = state.selectedLevels.join(',');
  const mod = state.timeMode === 'timer' ? 'Timer' : 'Rally';
  const kalan = Math.max(0, state.remainingTime);
  // Süre bonusu sadece bütün harfler bitince verilir (eskiden "Bitir"e basmak bile puan getiriyordu).
  const bonus = !tamamlandi ? 0 : (state.timeMode === 'timer' ? kalan * 2 : Math.max(0, 300 - state.elapsedTime));
  const puan = dogru * 100 + bonus;

  yaz('endTitle', neden === 'timeout' ? '⏰ Süre Doldu!' : '🏁 Oyun Tamamlandı');
  yaz('endSubtitle', `${ad}${sinif ? ` (${sinif})` : ''} • Seviye: ${seviye} • Mod: ${mod === 'Timer' ? 'Geri Sayım' : 'Kronometre'} • Puan: ${puan}`);

  const kutu = (deger, etiket, renk) => el('div', { class: 'sum-box' }, el('strong', { style: `color:var(--${renk})` }, deger), el('span', {}, etiket));
  $('endSummaryGrid').replaceChildren(
    kutu(dogru, 'Doğru', 'green'), kutu(yanlis, 'Yanlış', 'red'), kutu(pas, 'Pas / Boş', 'orange'),
    state.timeMode === 'timer' ? kutu(`${kalan} sn`, 'Kalan Süre', 'accent') : kutu(`${state.elapsedTime} sn`, 'Bitirme Süresi', 'accent'));

  $('reviewTableHead').replaceChildren(el('tr', {}, ['Harf', 'Kural', 'Kelime', dil().kod === 'tr' ? 'İngilizcesi' : 'Türkçe Anlam', 'Durum'].map((b) => el('th', {}, b))));
  $('reviewTableBody').replaceChildren(...state.deck.map((item) => {
    const [sinifAdi, etiket] = item.status === 'correct' ? ['st-correct', 'Doğru'] : item.status === 'wrong' ? ['st-wrong', 'Yanlış'] : ['st-pass', 'Pas / Boş'];
    return el('tr', {},
      el('td', {}, el('strong', {}, item.letter)),
      el('td', {}, kuralMetni(item)),
      el('td', {}, el('strong', {}, item.wordData.word)),
      el('td', {}, item.wordData.tr || ''),
      el('td', {}, el('span', { class: `status-dot ${sinifAdi}` }, etiket)));
  }));

  const turnuva = state.playMode === 'teacher' && state.isTournament;
  if (turnuva) state.tournamentSession.push({ studentName: ad, className: sinif, correct: dogru, wrong: yanlis, pass: pas, seconds: state.elapsedTime, remaining: kalan });
  gizle('btnNextTournamentStudent', !turnuva);
  gizle('btnFinishTournament', !turnuva);
  gizle('tournamentBoardBox', true);

  ekranGoster('endScreen');
  sonucuGonder({
    type: state.playMode === 'teacher' ? 'tournament' : 'leaderboard',
    tournamentName: state.isTournament ? ($('inputTournamentName').value.trim() || 'Genel Turnuva') : 'Tekli Oyun',
    studentName: ad, className: sinif, level: seviye, mode: mod,
    correct: dogru, wrong: yanlis, pass: pas, total: state.deck.length,
    seconds: state.elapsedTime, remainingSeconds: kalan, completed: tamamlandi, score: puan,
  });
}
