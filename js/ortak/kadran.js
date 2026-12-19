// Döner süre düğmesi (rotary dial).
import { $ } from './ui.js';

export function cizgileriOlustur(kapId, adet, yaricap = 78) {
  const kap = $(kapId);
  if (!kap) return;
  kap.replaceChildren();
  for (let i = 0; i < adet; i++) {
    const t = document.createElement('div');
    t.className = 'rotary-tick';
    const derece = -135 + (i / (adet - 1)) * 270;
    t.style.transformOrigin = `50% ${yaricap}px`;
    t.style.transform = `translateX(-50%) rotate(${derece}deg)`;
    kap.appendChild(t);
  }
}

export function kadranGoster(isaretciId, cizgiId, deger, min, max) {
  const oran = Math.min(1, Math.max(0, (deger - min) / (max - min)));
  const isaretci = $(isaretciId);
  if (isaretci) isaretci.style.transform = `rotate(${-135 + oran * 270}deg)`;
  const cizgiler = $(cizgiId);
  if (cizgiler) {
    const hepsi = [...cizgiler.querySelectorAll('.rotary-tick')];
    const yanan = Math.round(oran * hepsi.length);
    hepsi.forEach((t, i) => t.classList.toggle('lit', i <= yanan));
  }
}

/** Sürükleyerek değer seçme. min/max/adim fonksiyon da olabilir (değişken aralıklar için). */
export function surukle(kadranId, min, max, adim, degisince) {
  const kadran = $(kadranId);
  if (!kadran) return;
  let suruk = false;
  const deger = (x) => (typeof x === 'function' ? x() : x);

  const guncelle = (cx, cy) => {
    const r = kadran.getBoundingClientRect();
    let aci = Math.atan2(cy - (r.top + r.height / 2), cx - (r.left + r.width / 2)) * (180 / Math.PI) + 90;
    if (aci > 180) aci -= 360;
    const oran = (Math.min(135, Math.max(-135, aci)) + 135) / 270;
    const [mn, mx, ad] = [deger(min), deger(max), deger(adim)];
    const ham = mn + oran * (mx - mn);
    degisince(Math.min(mx, Math.max(mn, Math.round(ham / ad) * ad)));
  };

  kadran.addEventListener('pointerdown', (e) => {
    suruk = true;
    kadran.setPointerCapture(e.pointerId);
    guncelle(e.clientX, e.clientY);
  });
  kadran.addEventListener('pointermove', (e) => { if (suruk) guncelle(e.clientX, e.clientY); });
  kadran.addEventListener('pointerup', () => { suruk = false; });
  kadran.addEventListener('pointercancel', () => { suruk = false; });
}
