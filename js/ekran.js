// Ekranlar arası geçiş ve üst çubuk.
import { state } from './durum.js';
import { $, gizle } from './ortak/ui.js';

const EKRANLAR = [
  'setupScreen', 'gameScreen', 'wordGameScreen', 'tabuGameScreen', 'tabuEndScreen',
  'tabuCardsArchiveScreen', 'passPromptScreen', 'endScreen', 'leaderboardView',
];

export function ekranGoster(id) {
  EKRANLAR.forEach((s) => gizle(s, s !== id));
  const kurulumda = id === 'setupScreen';
  gizle('btnTopLeaderboard', !kurulumda);
  gizle('btnTopHome', kurulumda);
  gizle('btnTopGear', kurulumda || id === 'leaderboardView' || id === 'endScreen' || id === 'tabuEndScreen' || id === 'tabuCardsArchiveScreen');
  gizle('langSwitch', !kurulumda);
  window.scrollTo({ top: 0 });
}

export const ekranAcikMi = (id) => !$(id).classList.contains('hidden');

export function cihazGorunumu() {
  document.body.classList.toggle('mobile-view', state.activeModule === 'taboo' || state.deviceMode === 'mobile');
}
