// Ses efektleri (Web Audio ile üretilir, dosya gerekmez).
import { depo } from './ui.js';

let ctx = null;
let acik = depo.al('arena_ses', true);

export const sesAcikMi = () => acik;
export function sesAyarla(deger) {
  acik = !!deger;
  depo.koy('arena_ses', acik);
}

function baglam() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) ctx = new C();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function ton(frek, sure, tip = 'sine', gecikme = 0, tepe = 0.16) {
  if (!acik) return;
  const c = baglam();
  if (!c) return;
  const t0 = c.currentTime + gecikme;
  const osc = c.createOscillator();
  const kazanc = c.createGain();
  osc.type = tip;
  osc.frequency.setValueAtTime(frek, t0);
  kazanc.gain.setValueAtTime(0.0001, t0);
  kazanc.gain.exponentialRampToValueAtTime(tepe, t0 + 0.015);
  kazanc.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
  osc.connect(kazanc);
  kazanc.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + sure + 0.02);
}

export function efekt(tur) {
  if (!acik) return;
  switch (tur) {
    case 'correct':
      ton(523.25, 0.14, 'triangle', 0, 0.18); ton(659.25, 0.16, 'triangle', 0.11, 0.18); ton(783.99, 0.28, 'triangle', 0.22, 0.2); break;
    case 'wrong': case 'taboo':
      ton(233.08, 0.18, 'sawtooth', 0, 0.14); ton(174.61, 0.28, 'sawtooth', 0.15, 0.15); break;
    case 'pass':
      ton(440, 0.11, 'sine', 0, 0.14); ton(392, 0.14, 'sine', 0.09, 0.12); break;
    case 'check': case 'letter':
      ton(587.33, 0.09, 'sine', 0, 0.12); break;
    case 'stop':
      ton(493.88, 0.12, 'triangle', 0, 0.15); ton(369.99, 0.16, 'triangle', 0.1, 0.14); break;
    case 'finish':
      ton(523.25, 0.15, 'triangle', 0, 0.16); ton(659.25, 0.15, 'triangle', 0.14, 0.16);
      ton(783.99, 0.15, 'triangle', 0.28, 0.16); ton(1046.5, 0.35, 'triangle', 0.42, 0.18); break;
    case 'start':
      ton(392.0, 0.12, 'triangle', 0, 0.16); ton(523.25, 0.12, 'triangle', 0.11, 0.16);
      ton(659.25, 0.14, 'triangle', 0.22, 0.17); ton(783.99, 0.28, 'triangle', 0.34, 0.19); break;
    default: break;
  }
}
