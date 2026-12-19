// Ana menü ayarları, dil seçimi ve oyun içi ⚙️ penceresi.
import { state } from './durum.js';
import { dil, dilSec } from './dil.js';
import { $, el, gizle, yaz, depo } from './ortak/ui.js';
import { sesAcikMi, sesAyarla } from './ortak/ses.js';
import { cizgileriOlustur, kadranGoster, surukle } from './ortak/kadran.js';
import { kelimeleriYukle } from './kelimeler.js';
import { cemberiCiz } from './oyunlar/passaparola.js';
import { ekranAcikMi } from './ekran.js';

const SURE = {
  passaparola: { alan: 'timerSeconds', min: 30, max: 300, adim: 5, yazi: 'dialSecondsText', isaretci: 'pointerPass', cizgi: 'ticksPass' },
  wordgame: { alan: 'wgTimerSeconds', min: 60, max: 480, adim: 15, yazi: 'wgDialSecondsText', isaretci: 'pointerWg', cizgi: 'ticksWg' },
  taboo: { alan: 'tabuDurationSec', min: 30, max: 300, adim: 5, yazi: 'tabuDialSecondsText', isaretci: 'pointerTabu', cizgi: 'ticksTabu' },
};

export function ayarlariKur() {
  cizgileriOlustur('ticksPass', 24);
  cizgileriOlustur('ticksWg', 24);
  cizgileriOlustur('ticksTabu', 24);
  cizgileriOlustur('ticksModal', 20, 62);
  Object.entries(SURE).forEach(([modul, s]) => {
    surukle(s.isaretci.replace('pointer', 'rotary'), s.min, s.max, s.adim, (v) => sureAyarla(modul, v));
    sureCiz(modul);
  });
  const aktif = () => SURE[state.activeModule];
  surukle('rotaryModal', () => aktif().min, () => aktif().max, () => aktif().adim, (v) => { sureAyarla(state.activeModule, v); disliPenceresiniGuncelle(); });

  dilUygula(state.dil, false);
  cihazGorunumuSec(state.deviceMode);
  sesYazilari();
  turSayilari();
  modulSec('passaparola');
}

// ==================== DİL ====================

export function dilUygula(kod, yukle = true) {
  state.dil = kod === 'tr' ? 'tr' : 'en';
  depo.koy('arena_dil', state.dil);
  dilSec(state.dil);
  document.querySelectorAll('[data-a="dilSec"]').forEach((b) => b.classList.toggle('active', b.dataset.v === state.dil));
  yaz('arenaTitle', state.dil === 'tr' ? 'Türkçe Kelime Oyunları Arenası' : 'İngilizce Kelime Oyunları Arenası');
  yaz('topModuleTitle', state.dil === 'tr' ? 'Türkçe Kelime Oyunları' : 'İngilizce Kelime Oyunları');
  seviyeCipleri();
  ipucuListesi();
  if (yukle) kelimeleriYukle();
}

function seviyeCipleri() {
  const kodlar = dil().seviyeler.map((s) => s.kod);
  // Dil değişince seçimler o dilin ilk seviyesine döner
  if (!state.selectedLevels.every((l) => kodlar.includes(l)) || !state.selectedLevels.length) state.selectedLevels = [kodlar[0]];
  if (!state.tabuLevels.every((l) => kodlar.includes(l)) || !state.tabuLevels.length) state.tabuLevels = [kodlar[0]];
  [['levelChips', 'selectedLevels'], ['tabuLevelChips', 'tabuLevels']].forEach(([kap, alan]) => {
    const secili = state[alan];
    const hepsi = secili.length === kodlar.length && kodlar.length > 1;
    $(kap).replaceChildren(
      ...dil().seviyeler.map((s) => el('button', { type: 'button', class: `chip ${!hepsi && secili.includes(s.kod) ? 'active' : ''}`, 'data-a': 'seviye', 'data-v': `${alan}:${s.kod}` }, s.ad)),
      el('button', { type: 'button', class: `chip ${hepsi ? 'active' : ''}`, 'data-a': 'seviye', 'data-v': `${alan}:ALL` }, 'Karma'));
  });
}

export function seviyeDegistir(deger) {
  const [alan, kod] = deger.split(':');
  const kodlar = dil().seviyeler.map((s) => s.kod);
  const hepsiSeciliydi = state[alan].length === kodlar.length;
  if (kod === 'ALL') state[alan] = [...kodlar];
  else {
    const mevcut = hepsiSeciliydi ? [] : state[alan];
    const yeni = mevcut.includes(kod) ? mevcut.filter((k) => k !== kod) : [...mevcut, kod];
    state[alan] = yeni.length ? kodlar.filter((k) => yeni.includes(k)) : [kodlar[0]];
  }
  seviyeCipleri();
}

// ==================== MODÜL VE MOD ====================

const MODUL_ADI = { passaparola: 'Passaparola', wordgame: 'Kelime Oyunu', taboo: 'Tabu' };

export function modulSec(mod) {
  state.activeModule = mod;
  const pas = mod === 'passaparola';
  const tabu = mod === 'taboo';
  ['passaparola', 'wordgame', 'taboo'].forEach((m) => $(`card-${m}`).classList.toggle('selected', m === mod));
  gizle('mod12SetupGrid', tabu);
  gizle('tabuSetupGrid', !tabu);
  gizle('passaparolaTimeControls', !pas);
  gizle('wordGameTimeControls', mod !== 'wordgame');
  gizle('passFlowField', !pas);
  if (!pas) turnuvaModu(false);
  gizle('teacherTournamentToggle', !(pas && state.playMode === 'teacher'));
  yaz('settingsHeaderLabel', `${MODUL_ADI[mod]} — Oyun Ayarları`);
  yaz('btnStartArena', `🚀 ${MODUL_ADI[mod]} Başlat`);
  document.body.classList.toggle('mobile-view', tabu || state.deviceMode === 'mobile');
}

export function cihazGorunumuSec(mod) {
  state.deviceMode = mod;
  document.body.classList.toggle('mobile-view', state.activeModule === 'taboo' || mod === 'mobile');
  ['setupViewSmart', 'modalViewSmart'].forEach((id) => $(id)?.classList.toggle('active', mod === 'smartboard'));
  ['setupViewMobile', 'modalViewMobile'].forEach((id) => $(id)?.classList.toggle('active', mod === 'mobile'));
  $('stageContainer').className = mod === 'smartboard' ? 'stage-smartboard' : 'stage-mobile';
  $('wgStageContainer').className = mod === 'smartboard' ? 'wg-stage-smartboard' : 'wg-stage-mobile';
  if (state.deck.length && ekranAcikMi('gameScreen')) cemberiCiz();
}

export function oyunModu(mod) {
  state.playMode = mod;
  $('modeTeacher').classList.toggle('active', mod === 'teacher');
  $('modeStudent').classList.toggle('active', mod === 'student');
  gizle('teacherTournamentToggle', !(state.activeModule === 'passaparola' && mod === 'teacher'));
  if (mod === 'student') turnuvaModu(false);
}

export function turnuvaModu(acik) {
  state.isTournament = acik;
  $('tournSingle').classList.toggle('active', !acik);
  $('tournMulti').classList.toggle('active', acik);
  gizle('tournamentNameField', !acik);
  if (!acik) turnuvaHavuzunuSifirla();
}

export function turnuvaHavuzunuSifirla() {
  state.usedTournamentWords.clear();
  state.tournamentSession = [];
  yaz('tournamentPoolInfo', 'Turnuva havuzu: 0 kelime');
}

export function zamanModu(mod) {
  state.timeMode = mod;
  $('timeTimer').classList.toggle('active', mod === 'timer');
  $('timeRally').classList.toggle('active', mod === 'rally');
  gizle('timerDialBox', mod !== 'timer');
  gizle('rallyInfoBox', mod !== 'rally');
}

export function pasAkisi(akis) {
  state.passFlow = akis;
  $('passAuto').classList.toggle('active', akis === 'auto');
  $('passManual').classList.toggle('active', akis === 'manual');
}

// ==================== SÜRE ====================

function sureAyarla(modul, deger) {
  const s = SURE[modul];
  state[s.alan] = Math.min(s.max, Math.max(s.min, deger));
  sureCiz(modul);
}

function sureCiz(modul) {
  const s = SURE[modul];
  yaz(s.yazi, state[s.alan]);
  kadranGoster(s.isaretci, s.cizgi, state[s.alan], s.min, s.max);
}

/** "passaparola:-15" gibi değerler */
export function sureDegistir(deger) {
  const [modul, fark] = String(deger).split(':');
  const m = modul === 'aktif' ? state.activeModule : modul;
  sureAyarla(m, state[SURE[m].alan] + Number(fark));
  disliPenceresiniGuncelle();
}

// ==================== TABU ====================

export function tabuModu(mod) {
  state.tabuPlayMode = mod;
  $('tabuModeTeam').classList.toggle('active', mod === 'team');
  $('tabuModeSolo').classList.toggle('active', mod === 'solo');
  gizle('tabuTeamNamesBox', mod !== 'team');
  gizle('tabuSoloNameBox', mod !== 'solo');
}

export function tabuTur(deger) {
  const [alan, fark] = deger.split(':');
  if (alan === 'tur') state.tabuTotalRounds = Math.min(10, Math.max(3, state.tabuTotalRounds + Number(fark)));
  else state.tabuSubRounds = Math.min(5, Math.max(0, state.tabuSubRounds + Number(fark)));
  turSayilari();
}

function turSayilari() {
  yaz('tabuRoundsValue', `${state.tabuTotalRounds} Tur`);
  yaz('tabuSubRoundsValue', `${state.tabuSubRounds} Ara`);
}

// ==================== İPUÇLARI ====================

function ipucuListesi() {
  const kaydet = () => depo.koy('arena_ipucu_sirasi', state.hintOrder);
  $('hintOrderList').replaceChildren(...state.hintOrder.map((h, i) => el('div', { class: 'hint-item' },
    el('label', { class: 'hint-left' },
      el('input', { type: 'checkbox', checked: h.enabled, onchange: () => { h.enabled = !h.enabled; kaydet(); ipucuListesi(); } }),
      el('span', {}, `${i + 1}. ${dil().m.ipucu[h.id]}`)),
    el('div', { class: 'hint-arrows' },
      el('button', { type: 'button', disabled: i === 0, 'aria-label': 'Yukarı', onclick: () => tasi(i, -1) }, '↑'),
      el('button', { type: 'button', disabled: i === state.hintOrder.length - 1, 'aria-label': 'Aşağı', onclick: () => tasi(i, 1) }, '↓')))));
  function tasi(i, yon) {
    const j = i + yon;
    [state.hintOrder[i], state.hintOrder[j]] = [state.hintOrder[j], state.hintOrder[i]];
    kaydet();
    ipucuListesi();
  }
}

// ==================== SES VE ⚙️ ====================

export function sesAcKapa() {
  sesAyarla(!sesAcikMi());
  sesYazilari();
  disliPenceresiniGuncelle();
}

function sesYazilari() {
  const acik = sesAcikMi();
  ['setupSoundBtn', 'setupTabuSoundBtn'].forEach((id) => {
    yaz(id, acik ? '🔊 Ses Efektleri: Açık' : '🔇 Ses Efektleri: Kapalı');
    $(id).classList.toggle('active', acik);
  });
}

export function disliAc() {
  disliPenceresiniGuncelle();
  gizle('gearModalBackdrop', false);
}

export function disliKapat() {
  gizle('gearModalBackdrop', true);
}

function disliPenceresiniGuncelle() {
  const acik = sesAcikMi();
  yaz('modalSoundBtn', acik ? '🔊 Ses Açık' : '🔇 Ses Kapalı');
  $('modalSoundBtn').classList.toggle('active', acik);
  gizle('gearViewSection', state.activeModule === 'taboo');
  const s = SURE[state.activeModule];
  yaz('modalDialSecondsText', state[s.alan]);
  kadranGoster('pointerModal', 'ticksModal', state[s.alan], s.min, s.max);
}
