// Bas-konuş konuşma tanıma. Passaparola ve Kelime Oyunu aynı modülü kullanır.
import { dil, kelimelereBol } from '../dil.js';

let aktifTanima = null;
let dinleniyor = false;
let durunca = null;          // arayüzü sıfırlamak için geri çağırma

export const destekleniyor = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export const dinliyorMu = () => dinleniyor;

export function durdur() {
  dinleniyor = false;
  if (aktifTanima) {
    try { aktifTanima.onend = null; aktifTanima.abort(); } catch { /* yok say */ }
    aktifTanima = null;
  }
  const cb = durunca;
  durunca = null;
  if (cb) cb();
}

/**
 * @param {object} o
 * @param {(kelimeler:string[], ham:string)=>void} o.sonuc  her ara sonuçta çağrılır
 * @param {(mesaj:string)=>void} o.durum                    durum yazısı
 * @param {()=>void} o.basladi / o.bitti                    buton görünümü için
 */
export function dinle(o) {
  const Tanima = window.SpeechRecognition || window.webkitSpeechRecognition;
  const m = dil().m;
  if (!Tanima) { o.durum?.(m.mikDesteklenmiyor); return false; }

  durdur();
  const tanima = new Tanima();
  tanima.lang = dil().konusmaDili;
  tanima.continuous = false;
  tanima.interimResults = true;
  tanima.maxAlternatives = 5;

  aktifTanima = tanima;
  dinleniyor = true;
  durunca = o.bitti || null;
  o.basladi?.();

  tanima.onstart = () => o.durum?.(m.dinleniyor);
  tanima.onerror = (e) => {
    durdur();
    o.durum?.(e.error === 'no-speech' ? m.mikSesYok : m.mikHata(e.error));
  };
  tanima.onresult = (e) => {
    const parcalar = [];
    for (let i = 0; i < e.results.length; i++) {
      for (let j = 0; j < e.results[i].length; j++) {
        const t = e.results[i][j].transcript.trim();
        if (t) parcalar.push(t);
      }
    }
    const ham = parcalar.join(' | ');
    if (!ham) return;
    o.sonuc(kelimelereBol(ham), ham);
  };
  tanima.onend = () => {
    if (dinleniyor) {
      durdur();
      o.durum?.(m.mikTekrar);
    }
  };

  try { tanima.start(); } catch {
    durdur();
    o.durum?.(m.mikHata('start'));
    return false;
  }
  return true;
}

/**
 * Hedef kelime söylendi mi? Çok kelimeli hedefler ("according to") için
 * ardışık kelimeleri birleştirerek de bakar.
 */
export function eslesiyorMu(kelimeler, hedefTemiz) {
  if (!hedefTemiz) return false;
  if (kelimeler.includes(hedefTemiz)) return true;
  for (let i = 0; i < kelimeler.length; i++) {
    let birlesik = '';
    for (let j = i; j < Math.min(kelimeler.length, i + 4); j++) {
      birlesik += kelimeler[j];
      if (birlesik === hedefTemiz) return true;
    }
  }
  return false;
}
