// Giriş noktası: modülleri bağlar, data-a="eylem" tıklamalarını ilgili fonksiyona yönlendirir.
import { state } from './durum.js';
import { $, gizle } from './ortak/ui.js';
import * as konusma from './ortak/konusma.js';
import { kelimeleriYukle } from './kelimeler.js';
import { ekranGoster, ekranAcikMi } from './ekran.js';
import * as ayar from './ayarlar.js';
import * as pp from './oyunlar/passaparola.js';
import * as ko from './oyunlar/kelimeOyunu.js';
import * as tabu from './oyunlar/tabu.js';
import { liderlikAc, liderlikFiltre, turnuvaTablosu } from './skor.js';

function oyunuBaslat() {
  if (state.activeModule === 'taboo') tabu.baslat();
  else if (state.activeModule === 'wordgame') ko.baslat();
  else pp.baslat();
}

function anaMenu() {
  Object.assign(state, { gameActive: false, wgActive: false, wgInGuessWindow: false, tabuActive: false, tabuPaused: false, tabuWaitingReady: false, answerRevealed: false });
  [state.timerInterval, state.wgMainInterval, state.wgGuessInterval, state.tabuInterval].forEach(clearInterval);
  konusma.durdur();
  ayar.disliKapat();
  ayar.modulSec(state.activeModule || 'passaparola');
  ekranGoster('setupScreen');
}

const EYLEMLER = {
  // Menü ve ayarlar
  dilSec: (v) => ayar.dilUygula(v),
  modulSec: (v) => ayar.modulSec(v),
  oyunModu: (v) => ayar.oyunModu(v),
  cihaz: (v) => ayar.cihazGorunumuSec(v),
  turnuva: (v) => ayar.turnuvaModu(v === 'true'),
  zamanModu: (v) => ayar.zamanModu(v),
  pasAkisi: (v) => ayar.pasAkisi(v),
  sure: (v) => ayar.sureDegistir(v),
  seviye: (v) => ayar.seviyeDegistir(v),
  ses: () => ayar.sesAcKapa(),
  tabuModu: (v) => ayar.tabuModu(v),
  tabuTur: (v) => ayar.tabuTur(v),
  basla: () => oyunuBaslat(),
  anaMenu: () => anaMenu(),
  disliAc: () => ayar.disliAc(),
  disliKapat: () => ayar.disliKapat(),
  disliMenu: () => anaMenu(),
  liderlik: () => liderlikAc(state.activeModule === 'wordgame' ? 'wordgame' : 'passaparola'),
  lbFiltre: (v) => liderlikFiltre(v),

  // Passaparola
  ppCevap: () => pp.cevabiGoster(),
  ppIpucu: () => pp.sonrakiIpucu(),
  ppIsaret: (v) => pp.isaretle(v),
  ppGeriAl: () => pp.geriAl(),
  ppBitir: () => pp.bitir('manual'),
  ppKonus: () => pp.basKonus(),
  ppYaz: () => pp.yaziylaCevap(),
  ppPasTuru: () => pp.pasTurunaDevam(),
  ppPasBitir: () => pp.bitir('completed'),
  siradakiOgrenci: () => { $('inputStudentName').value = ''; anaMenu(); $('inputStudentName').focus(); },
  turnuvaTablosu: () => turnuvaTablosu(),
  tekrarOyna: () => oyunuBaslat(),

  // Kelime Oyunu
  wgHarf: () => ko.harfAl(),
  wgDurdur: () => ko.sureyiDurdur(),
  wgKlavye: () => ko.klavyeAcKapa(),
  wgYaz: () => ko.yaziylaTahmin(),
  wgKonus: () => ko.basKonus(),
  wgCevap: () => ko.cevabiGoster(),
  wgSonuc: (v) => ko.sonuclandir(v === 'true'),
  wgIpucu: () => ko.sonrakiIpucu(),
  wgBitir: () => ko.bitir('manual'),

  // Tabu
  tabuHazir: () => tabu.hazirim(),
  tabuEylem: (v) => tabu.eylem(v),
  tabuDuraklat: () => tabu.duraklat(),
  tabuBitir: () => tabu.bitir(),
  tabuKartlar: () => tabu.oynananKartlar(),
  tabuSonEkran: () => ekranGoster('tabuEndScreen'),
  tabuDetay: () => $('tabuDetailsCollapse').classList.toggle('hidden'),
};

document.addEventListener('click', (e) => {
  const hedef = e.target.closest('[data-a]');
  if (!hedef || hedef.disabled) return;
  const eylem = EYLEMLER[hedef.dataset.a];
  if (!eylem) return console.warn('Bilinmeyen eylem:', hedef.dataset.a);
  eylem(hedef.dataset.v, hedef, e);
});

// ⚙️ penceresinin dışına tıklayınca kapansın
$('gearModalBackdrop').addEventListener('click', (e) => { if (e.target === e.currentTarget) ayar.disliKapat(); });

// Yazı kutularında Enter
$('wgGuessInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') ko.yaziylaTahmin(); });
$('ppGuessInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') pp.yaziylaCevap(); });
$('inputTournamentName').addEventListener('change', () => ayar.turnuvaHavuzunuSifirla());

// Esc: ⚙️ penceresini kapat
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('gearModalBackdrop').classList.contains('hidden')) ayar.disliKapat();
});

window.addEventListener('resize', () => {
  if (state.deck.length && ekranAcikMi('gameScreen')) pp.cemberiCiz();
});

// Yanlışlıkla sayfadan çıkmaya karşı (oyun sürerken)
window.addEventListener('beforeunload', (e) => {
  if (state.gameActive || state.wgActive || state.tabuActive) { e.preventDefault(); e.returnValue = ''; }
});

ayar.ayarlariKur();
kelimeleriYukle();
gizle('appLoading', true);
