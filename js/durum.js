// Ortak oyun durumu. Her oyun modülü kendi alanlarını kullanır.
import { depo } from './ortak/ui.js';

export const state = {
  dil: depo.al('arena_dil', 'en'),
  activeModule: 'passaparola',
  wordBank: [],
  wordBankSource: 'yerlesik',          // 'sunucu' | 'onbellek' | 'yerlesik'
  deviceMode: window.innerWidth < 900 ? 'mobile' : 'smartboard',
  playMode: 'teacher',
  isTournament: false,
  tournamentSession: [],
  usedTournamentWords: new Set(),
  timeMode: 'timer',
  timerSeconds: 120,
  wgTimerSeconds: 240,
  selectedLevels: [],
  passFlow: 'auto',
  hintOrder: depo.al('arena_ipucu_sirasi', null) || [
    { id: 'synant', enabled: true },
    { id: 'definition', enabled: true },
    { id: 'example', enabled: true },
    { id: 'ceviri', enabled: true },
  ],

  // Passaparola
  deck: [],
  currentIndex: 0,
  revealedClueCount: 0,
  answerRevealed: false,
  passCancelledForCurrent: false,
  inPassRound: false,
  remainingTime: 120,
  elapsedTime: 0,
  timerInterval: null,
  history: [],
  gameActive: false,

  // Kelime Oyunu
  wgDeck: [],
  wgIndex: 0,
  wgScore: 0,
  wgTotalRevealedLetters: 0,
  wgRemainingTime: 240,
  wgElapsedTime: 0,
  wgMainInterval: null,
  wgGuessInterval: null,
  wgInGuessWindow: false,
  wgGuessRemaining: 15,
  wgActive: false,

  // Tabu
  tabuPlayMode: 'team',
  tabuTeamA: 'Team A',
  tabuTeamB: 'Team B',
  tabuSoloName: '',
  tabuDurationSec: 90,
  tabuTotalRounds: 3,
  tabuSubRounds: 1,
  tabuLevels: [],
  tabuCurrentRound: 1,
  tabuCurrentSubRound: 1,
  tabuTurnIndex: 0,
  tabuActiveTeam: 'A',
  tabuScoreA: 0,
  tabuScoreB: 0,
  tabuScoreSolo: 0,
  tabuCorrectCount: 0,
  tabuTabooCount: 0,
  tabuPassCount: 0,
  tabuTurnPassesUsed: 0,
  tabuRemainingTime: 90,
  tabuPaused: false,
  tabuWaitingReady: false,
  tabuActive: false,
  tabuInterval: null,
  tabuCardPool: [],
  tabuCurrentCard: null,
  tabuPlayedCards: [],
};

// Eski kayıtlarda olmayan yeni ipucunu (örnek cümle) listeye ekle.
['synant', 'definition', 'example', 'ceviri'].forEach((id) => {
  if (!state.hintOrder.some((h) => h.id === id)) state.hintOrder.push({ id, enabled: true });
});
state.hintOrder = state.hintOrder.filter((h) => ['synant', 'definition', 'example', 'ceviri'].includes(h.id));
