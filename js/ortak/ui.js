// Küçük arayüz yardımcıları.

export const $ = (id) => document.getElementById(id);

/**
 * Güvenli eleman oluşturucu: metinler textContent ile yazılır, HTML olarak çalışmaz.
 *   el('td', { class: 'x', style: 'color:red' }, 'metin', baskaEleman)
 */
export function el(etiket, ozellikler = {}, ...cocuklar) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellikler || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of cocuklar.flat()) {
    if (c == null || c === false) continue;
    e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return e;
}

export function gizle(id, gizli = true) {
  const e = typeof id === 'string' ? $(id) : id;
  if (e) e.classList.toggle('hidden', gizli);
}

export function yaz(id, metin) {
  const e = $(id);
  if (e) e.textContent = metin;
}

/** Ekranın üstünde kısa bildirim (alert() yerine). tur: 'bilgi' | 'hata' | 'basari' */
export function bildir(mesaj, tur = 'bilgi', sure = 3200) {
  let kutu = $('toastKutu');
  if (!kutu) {
    kutu = el('div', { id: 'toastKutu', 'aria-live': 'polite' });
    document.body.append(kutu);
  }
  const t = el('div', { class: `toast toast-${tur}` }, mesaj);
  kutu.append(t);
  requestAnimationFrame(() => t.classList.add('gorunur'));
  setTimeout(() => { t.classList.remove('gorunur'); setTimeout(() => t.remove(), 300); }, sure);
}

/** localStorage bazı ortamlarda (gizli mod) hata fırlatabilir. */
export const depo = {
  al(anahtar, varsayilan = null) {
    try { const v = localStorage.getItem(anahtar); return v == null ? varsayilan : JSON.parse(v); } catch { return varsayilan; }
  },
  koy(anahtar, deger) {
    try { localStorage.setItem(anahtar, JSON.stringify(deger)); } catch { /* yok say */ }
  },
};

/**
 * Çift tıklama koruması: aynı anahtar için `ms` süresince ikinci çağrıyı reddeder.
 * Akıllı tahtada hızlı/çift dokunuşların soru atlatmasını engeller.
 */
const kilitler = new Map();
export function kilitli(anahtar, ms = 450) {
  const simdi = Date.now();
  if ((kilitler.get(anahtar) || 0) > simdi) return true;
  kilitler.set(anahtar, simdi + ms);
  return false;
}

export function sureYaz(sn) {
  const s = Math.max(0, sn);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function konfeti() {
  const renkler = ['#22c55e', '#38bdf8', '#facc15', '#ef4444', '#a855f7'];
  for (let i = 0; i < 42; i++) {
    const p = el('div', { class: 'confetti-piece' });
    p.style.left = `${Math.random() * 100}vw`;
    p.style.background = renkler[i % renkler.length];
    p.style.animationDelay = `${Math.random() * 0.65}s`;
    p.style.animationDuration = `${2.1 + Math.random() * 1.2}s`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 3600);
  }
}

export const karistir = (dizi) => {
  const a = [...dizi];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
