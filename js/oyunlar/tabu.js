// MODÜL 3: TABU — yasaklı kelimeleri kullanmadan anlat.
import { state } from '../durum.js';
import { dil, temizle, tekKelimeMi, turKodu } from '../dil.js';
import { $, el, gizle, yaz, kilitli, sureYaz, konfeti, karistir } from '../ortak/ui.js';
import { efekt } from '../ortak/ses.js';
import { yedekListe } from '../kelimeler.js';
import { ekranGoster, cihazGorunumu } from '../ekran.js';

const IZINLI_TURLER = ['noun', 'verb'];
const PAS_HAKKI = 3;
const RENKLER = ['a1', 'a2', 'b1', 'b2'];

/** Kart rengi: seviyenin dildeki sırasına göre. */
function renkSinifi(seviye) {
  const i = dil().seviyeler.findIndex((s) => s.kod === seviye);
  return `tabu-lvl-${RENKLER[Math.max(0, Math.min(RENKLER.length - 1, i))]}`;
}

function belirteci(ham, hedef) {
  const t = temizle(ham);
  if (!t || t.length < 2 || t === hedef) return '';
  if (t.startsWith(hedef) || hedef.startsWith(t)) return '';     // "teach" kartında "teacher" yasaklanmaz, zaten ele verir
  return t;
}

/**
 * Yasaklı kelimeler: önce tablodaki Taboo sütunu, sonra eş/zıt anlamlılar,
 * sonra aynı kategorideki kelimeler. Alakasız dolgu kelimeler artık eklenmiyor.
 */
function yasakliKelimeler(kayit, havuz) {
  const hedef = temizle(kayit.word);
  const lvlIdx = dil().seviyeler.findIndex((s) => s.kod === kayit.level);
  const adet = lvlIdx >= 2 ? 5 : 4;
  const sonuc = [];
  const kullanilan = new Set([hedef]);

  const ekle = (ham) => {
    if (!ham) return;
    if (Array.isArray(ham)) return ham.forEach(ekle);
    String(ham).split(/[,;/|]+/).forEach((parca) => {
      if (sonuc.length >= adet) return;
      const t = belirteci(parca, hedef);
      if (t && !kullanilan.has(t)) {
        kullanilan.add(t);
        sonuc.push(dil().buyuk(parca.trim()));
      }
    });
  };

  ekle(kayit.taboo);
  ekle(kayit.synonyms);
  ekle(kayit.antonyms);
  const kategori = String(kayit.category || '').trim().toLowerCase();
  if (kategori && sonuc.length < adet) {
    karistir(havuz.filter((w) => String(w.category || '').trim().toLowerCase() === kategori && temizle(w.word) !== hedef))
      .forEach((w) => ekle(w.word));
  }
  return sonuc.slice(0, adet);
}

function kartHavuzu() {
  const uygun = (w) => IZINLI_TURLER.includes(turKodu(w.pos)) && tekKelimeMi(w.word);
  let havuz = state.wordBank.filter((w) => state.tabuLevels.includes(w.level) && uygun(w));
  if (havuz.length < 15) havuz = [...havuz, ...yedekListe().filter(uygun)];
  return karistir(havuz).map((k) => ({
    word: dil().buyuk(k.word.trim()),
    level: k.level || '',
    pos: String(k.pos || '').trim(),
    forbidden: yasakliKelimeler(k, havuz),
  }));
}

const sahip = () => (state.tabuPlayMode === 'team'
  ? (state.tabuActiveTeam === 'A' ? state.tabuTeamA : state.tabuTeamB)
  : state.tabuSoloName);

export function baslat() {
  efekt('start');
  state.activeModule = 'taboo';
  cihazGorunumu();
  Object.assign(state, {
    tabuTeamA: $('inputTeamA').value.trim() || 'Team A',
    tabuTeamB: $('inputTeamB').value.trim() || 'Team B',
    tabuSoloName: $('inputSoloPlayer').value.trim() || 'Oyuncu',
    tabuCurrentRound: 1, tabuCurrentSubRound: 1, tabuTurnIndex: 0, tabuActiveTeam: 'A',
    tabuScoreA: 0, tabuScoreB: 0, tabuScoreSolo: 0, tabuCorrectCount: 0, tabuTabooCount: 0, tabuPassCount: 0,
    tabuTurnPassesUsed: 0, tabuRemainingTime: state.tabuDurationSec, tabuPaused: false,
    tabuWaitingReady: true, tabuActive: true, tabuPlayedCards: [], tabuCardPool: kartHavuzu(),
  });
  ekranGoster('tabuGameScreen');
  sonrakiKart();
  hazirEkrani(true);
  hudCiz();
  saatiBaslat();
}

function hazirEkrani(ilk = false) {
  state.tabuWaitingReady = true;
  state.tabuPaused = false;
  const ad = sahip();
  const ara = state.tabuSubRounds > 0 ? ` • Ara ${state.tabuCurrentSubRound}/${state.tabuSubRounds}` : '';
  yaz('tabuReadyBadge', ilk ? 'OYUN BAŞLANGICI' : 'SIRA DEVİR');
  yaz('tabuReadyTitle', `${ad} - Hazır mısın?`);
  yaz('tabuReadyDesc', state.tabuPlayMode === 'team'
    ? `Sıra ${ad} takımında! Kartları görmek ve süreyi başlatmak için butona bas.`
    : 'Yeni tur başlıyor! Kartları görmek ve süreyi başlatmak için butona bas.');
  yaz('tabuReadyRoundPill', `Tur ${state.tabuCurrentRound}/${state.tabuTotalRounds}${ara}`);
  yaz('tabuReadyDurationPill', `${state.tabuDurationSec} sn`);
  gizle('tabuReadyScreen', false);
  gizle('tabuActivePlayArea', true);
}

export function hazirim() {
  if (!state.tabuActive || !state.tabuWaitingReady) return;
  efekt('check');
  state.tabuWaitingReady = false;
  state.tabuRemainingTime = state.tabuDurationSec;
  gizle('tabuReadyScreen', true);
  gizle('tabuActivePlayArea', false);
  hudCiz();
}

function sonrakiKart() {
  if (!state.tabuCardPool.length) state.tabuCardPool = kartHavuzu();
  state.tabuCurrentCard = state.tabuCardPool.pop();
  kartiCiz(state.tabuCurrentCard);
}

function kartElemani(kart, ustSag) {
  return el('div', { class: `tabu-card ${renkSinifi(kart.level)}` },
    el('div', { class: 'tabu-card-head' }, el('span', {}, `${kart.level} • ${kart.pos.toUpperCase()}`), el('span', {}, ustSag)),
    el('div', { class: 'tabu-main-word-banner' }, el('div', { class: 'tabu-target-word' }, kart.word)),
    el('div', { class: 'tabu-card-body' },
      el('div', { class: 'tabu-forbidden-box' },
        el('div', { class: 'tabu-forbidden-title' }, 'YASAKLI KELİMELER'),
        kart.forbidden.length
          ? el('ul', { class: 'tabu-forbidden-list' }, kart.forbidden.map((w) => el('li', {}, w)))
          : el('p', { class: 'muted small' }, 'Bu kart için yasaklı kelime girilmemiş.'))));
}

function kartiCiz(kart) {
  if (!kart) return;
  $('tabuActiveCard').replaceWith(Object.assign(kartElemani(kart, 'TABU KARTI'), { id: 'tabuActiveCard' }));
}

function hudCiz() {
  const ara = state.tabuSubRounds > 0 ? ` • Ara ${state.tabuCurrentSubRound}/${state.tabuSubRounds}` : '';
  yaz('tabuTurnLabel', `Tur ${state.tabuCurrentRound}/${state.tabuTotalRounds}${ara} • ${sahip()}`);
  const kalanPas = Math.max(0, PAS_HAKKI - state.tabuTurnPassesUsed);
  yaz('tabuPassLeftLabel', `Pas Hakkı: ${kalanPas} / ${PAS_HAKKI}`);
  const kapali = state.tabuPaused || state.tabuWaitingReady;
  $('btnTabuPass').disabled = kalanPas <= 0 || kapali;
  $('btnTabuCorrect').disabled = kapali;
  $('btnTabuTaboo').disabled = kapali;

  const cip = (ad, puan, aktif) => el('div', { class: `tabu-score-chip ${aktif ? 'active-team' : ''}` }, el('span', {}, ad), el('strong', {}, puan));
  $('tabuScoreStrip').replaceChildren(...(state.tabuPlayMode === 'team'
    ? [cip(state.tabuTeamA, state.tabuScoreA, state.tabuActiveTeam === 'A'), cip(state.tabuTeamB, state.tabuScoreB, state.tabuActiveTeam === 'B')]
    : [cip(state.tabuSoloName, `${state.tabuScoreSolo} Puan`, true)]));
  saatiCiz();
}

function saatiBaslat() {
  clearInterval(state.tabuInterval);
  saatiCiz();
  state.tabuInterval = setInterval(() => {
    if (!state.tabuActive || state.tabuPaused || state.tabuWaitingReady) return;
    state.tabuRemainingTime--;
    saatiCiz();
    if (state.tabuRemainingTime <= 0) sureBitti();
  }, 1000);
}

function saatiCiz() {
  const sn = Math.max(0, state.tabuRemainingTime);
  const e = $('tabuTimerDisplay');
  e.textContent = sureYaz(sn);
  const durgun = state.tabuPaused || state.tabuWaitingReady;
  e.classList.toggle('danger', sn <= 15 && !durgun);
  e.classList.toggle('paused', durgun);
}

export function duraklat() {
  if (!state.tabuActive || state.tabuWaitingReady) return;
  state.tabuPaused = !state.tabuPaused;
  gizle('tabuPauseBanner', !state.tabuPaused);
  yaz('btnTabuPause', state.tabuPaused ? '▶ Devam Et' : '⏸️ Duraklat');
  hudCiz();
}

export function eylem(tur) {
  if (!state.tabuActive || state.tabuPaused || state.tabuWaitingReady || !state.tabuCurrentCard) return;
  if (kilitli('tabu', 350)) return;                // çift dokunuş iki kart saymasın

  if (tur === 'pass') {
    if (state.tabuTurnPassesUsed >= PAS_HAKKI) return;
    state.tabuTurnPassesUsed++;
    state.tabuPassCount++;
  } else {
    const fark = tur === 'correct' ? 1 : -1;
    if (tur === 'correct') state.tabuCorrectCount++; else state.tabuTabooCount++;
    if (state.tabuPlayMode === 'solo') state.tabuScoreSolo += fark;
    else if (state.tabuActiveTeam === 'A') state.tabuScoreA += fark;
    else state.tabuScoreB += fark;
  }
  efekt(tur);
  state.tabuPlayedCards.push({ ...state.tabuCurrentCard, outcome: tur, round: state.tabuCurrentRound, holder: sahip() });
  sonrakiKart();
  hudCiz();
}

function sureBitti() {
  efekt('stop');
  const turBasinaAdim = state.tabuPlayMode === 'team' ? 2 * Math.max(1, state.tabuSubRounds) : Math.max(1, state.tabuSubRounds);
  state.tabuTurnIndex++;
  if (state.tabuTurnIndex >= turBasinaAdim) {
    state.tabuTurnIndex = 0;
    state.tabuCurrentRound++;
  }
  if (state.tabuCurrentRound > state.tabuTotalRounds) return bitir();

  if (state.tabuSubRounds > 0) {
    const adim = state.tabuPlayMode === 'team' ? Math.floor(state.tabuTurnIndex / 2) : state.tabuTurnIndex;
    state.tabuCurrentSubRound = (adim % state.tabuSubRounds) + 1;
  }
  if (state.tabuPlayMode === 'team') state.tabuActiveTeam = state.tabuActiveTeam === 'A' ? 'B' : 'A';
  state.tabuTurnPassesUsed = 0;
  state.tabuRemainingTime = state.tabuDurationSec;
  state.tabuPaused = false;
  gizle('tabuPauseBanner', true);
  yaz('btnTabuPause', '⏸️ Duraklat');
  sonrakiKart();
  hazirEkrani(false);
  hudCiz();
}

export function bitir() {
  if (!state.tabuActive) return;
  state.tabuActive = false;
  state.tabuPaused = false;
  state.tabuWaitingReady = false;
  clearInterval(state.tabuInterval);
  efekt('finish');

  const { tabuScoreA: a, tabuScoreB: b, tabuTeamA: ta, tabuTeamB: tb } = state;
  if (state.tabuPlayMode === 'team') {
    if (a === b) {
      yaz('tabuWinnerName', '🤝 Berabere');
      yaz('tabuWinnerScore', `${a} Puan`);
      yaz('tabuLoserInfo', `${ta}: ${a} • ${tb}: ${b}`);
    } else {
      const [kazanan, kp, kaybeden, yp] = a > b ? [ta, a, tb, b] : [tb, b, ta, a];
      yaz('tabuWinnerName', `🏆 ${kazanan}`);
      yaz('tabuWinnerScore', `${kp} Puan`);
      yaz('tabuLoserInfo', `${kaybeden}: ${yp} Puan`);
    }
  } else {
    yaz('tabuWinnerName', `🏆 ${state.tabuSoloName}`);
    yaz('tabuWinnerScore', `${state.tabuScoreSolo} Puan`);
    yaz('tabuLoserInfo', `Doğru: ${state.tabuCorrectCount} • Tabu: ${state.tabuTabooCount} • Pas: ${state.tabuPassCount}`);
  }

  const satir = (etiket, ...deger) => el('div', {}, `${etiket}: `, ...deger);
  $('tabuDetailsContent').replaceChildren(
    satir('Mod', el('strong', {}, state.tabuPlayMode === 'team' ? 'Takımlı' : 'Bireysel')),
    satir('Tur / Ara Tur', el('strong', {}, `${state.tabuTotalRounds} Tur / ${state.tabuSubRounds} Ara Tur`)),
    satir('Tur Süresi', el('strong', {}, `${state.tabuDurationSec} sn`)),
    satir('Toplam', el('strong', { class: 'c-green' }, `${state.tabuCorrectCount} doğru`), ' • ',
      el('strong', { class: 'c-red' }, `${state.tabuTabooCount} tabu`), ' • ', el('strong', { class: 'c-orange' }, `${state.tabuPassCount} pas`)));
  gizle('tabuDetailsCollapse', true);
  yaz('tabuPlayedCountBtn', state.tabuPlayedCards.length);
  konfeti();
  ekranGoster('tabuEndScreen');
}

export function oynananKartlar() {
  const liste = $('tabuPlayedCardsList');
  if (!state.tabuPlayedCards.length) {
    liste.replaceChildren(el('p', { class: 'muted center' }, 'Henüz oynanmış kart yok.'));
  } else {
    const etiket = { correct: ['st-correct', '✓ DOĞRU (+1)'], taboo: ['st-wrong', '🚫 TABU (-1)'], pass: ['st-pass', '↻ PAS (0)'] };
    liste.replaceChildren(...state.tabuPlayedCards.map((k, i) => el('div', {},
      el('div', { class: 'played-card-head' },
        el('span', { class: `played-card-tag ${etiket[k.outcome][0]}` }, etiket[k.outcome][1]),
        el('small', { class: 'muted b' }, `#${i + 1} • ${k.holder}`)),
      kartElemani(k, `TUR ${k.round}`))));
  }
  ekranGoster('tabuCardsArchiveScreen');
}
