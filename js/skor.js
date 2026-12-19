// Skor gönderme, liderlik tablosu, turnuva tablosu.
import { state } from './durum.js';
import { apiGet, apiPost } from './ortak/api.js';
import { $, el, yaz } from './ortak/ui.js';
import { ekranGoster } from './ekran.js';

export async function sonucuGonder(veri) {
  const rozet = $('saveStatusText');
  rozet.textContent = '⏳ Skor kaydediliyor…';
  rozet.className = 'pill-btn save-badge';
  try {
    await apiPost({ ...veri, lang: state.dil });
    rozet.textContent = '✓ Skor kaydedildi';
    rozet.classList.add('ok');
  } catch (e) {
    rozet.textContent = `⚠ Kaydedilemedi: ${e.message}`;
    rozet.classList.add('hata');
    rozet.title = 'İnternet bağlantısını kontrol edip oyunu tekrar oynayabilirsin.';
  }
}

// ==================== LİDERLİK TABLOSU ====================

const lb = { tur: 'passaparola', mod: 'all', istekNo: 0 };

export function liderlikAc(tur) {
  if (tur) lb.tur = tur;
  ekranGoster('leaderboardView');
  liderlikYukle();
}

export function liderlikFiltre(deger) {
  if (deger === 'passaparola' || deger === 'wordgame') lb.tur = deger;
  else lb.mod = deger;
  liderlikYukle();
}

async function liderlikYukle() {
  const no = ++lb.istekNo;
  const kg = lb.tur === 'wordgame';
  document.querySelectorAll('[data-lb]').forEach((b) => b.classList.toggle('active', b.dataset.lb === lb.tur || b.dataset.lb === lb.mod));
  $('lbModFiltre').classList.toggle('hidden', kg);
  yaz('lbBaslikDil', state.dil === 'tr' ? '🇹🇷 Türkçe' : '🇬🇧 English');

  const basliklar = kg
    ? ['#', 'Öğrenci', 'Sınıf', 'Seviye', 'Doğru', 'Açık Harf', 'Kalan Sn', 'Puan']
    : ['#', 'Öğrenci', 'Sınıf', 'Seviye', 'Mod', 'Doğru', 'Süre', 'Puan'];
  $('leaderboardTableHead').replaceChildren(el('tr', {}, basliklar.map((b) => el('th', {}, b))));

  const govde = $('leaderboardTableBody');
  const bilgi = (metin) => govde.replaceChildren(el('tr', {}, el('td', { colspan: 8, class: 'muted' }, metin)));
  bilgi('Yükleniyor…');

  try {
    const r = await apiGet({ action: kg ? 'wordgame_leaderboard' : 'leaderboard', lang: state.dil, mode: lb.mod });
    if (no !== lb.istekNo) return;
    const liste = r.leaderboard || [];
    if (!liste.length) return bilgi('Henüz kayıt yok.');
    govde.replaceChildren(...liste.map((s, i) => el('tr', {},
      el('td', {}, el('strong', {}, i + 1)),
      el('td', {}, el('strong', {}, s.studentName)),
      el('td', {}, s.className || '—'),
      el('td', {}, s.level),
      kg ? null : el('td', {}, s.mode === 'Rally' ? 'Kronometre' : 'Geri Sayım'),
      el('td', { class: 'c-green' }, s.correct),
      kg ? el('td', {}, s.revealedLetters ?? 0) : el('td', {}, `${s.seconds} sn`),
      kg ? el('td', {}, `${s.remainingSeconds ?? 0} sn`) : null,
      el('td', {}, el('strong', {}, s.score)))));
  } catch (e) {
    if (no === lb.istekNo) bilgi(`Liderlik tablosu yüklenemedi: ${e.message}`);
  }
}

// ==================== TURNUVA ====================

export function turnuvaTablosu() {
  const sirali = [...state.tournamentSession].sort((a, b) =>
    b.correct - a.correct || (state.timeMode === 'timer' ? b.remaining - a.remaining : a.seconds - b.seconds));
  $('tournamentTableBody').replaceChildren(...sirali.map((s, i) => el('tr', {},
    el('td', {}, el('strong', {}, i + 1)),
    el('td', {}, el('strong', {}, s.studentName)),
    el('td', {}, s.className || '—'),
    el('td', { class: 'c-green b' }, s.correct),
    el('td', { class: 'c-red' }, s.wrong),
    el('td', { class: 'c-orange' }, s.pass),
    el('td', {}, `${s.seconds} sn`))));
  $('tournamentBoardBox').classList.remove('hidden');
}
