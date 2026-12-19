# Kelime Oyunları Arenası

Passaparola · Kelime Oyunu · Tabu — **İngilizce ve Türkçe**.
Arayüz GitHub Pages'te, kelimeler ve skorlar Google Sheets + Apps Script'te.

```
index.html                ← sayfa iskeleti (satır içi JS yok)
css/arena.css             ← tüm stiller
js/
  main.js                 ← giriş: modülleri bağlar, data-a="..." tıklamalarını yönlendirir
  config.js               ← Apps Script /exec adresi
  dil.js                  ← DİL PAKETLERİ (alfabe, harf kuralları, ekran yazıları, mikrofon dili)
  durum.js                ← ortak oyun durumu
  kelimeler.js            ← kelime havuzu: sunucu → cihaz önbelleği → yerleşik liste
  ipucu.js                ← soru metni ve ipuçları
  ayarlar.js              ← ana menü ayarları, dil seçimi, ⚙️ penceresi
  ekran.js · skor.js      ← ekran geçişi · skor gönderme ve liderlik tablosu
  oyunlar/  passaparola.js · kelimeOyunu.js · tabu.js
  ortak/    api.js · ui.js · ses.js · kadran.js · konusma.js
  veri/     yedek-en.js · yedek-tr.js   ← sunucuya ulaşılamazsa kullanılan kelimeler
backend/Code.gs           ← Apps Script'e yapıştırılacak tek dosya
```

## Kurulum
1. Bu dosyaları repoya gönder (eski tek parça `index.html`'in yerine geçer).
2. Tablo → **Uzantılar → Apps Script** → `Code.gs`'nin içini sil, `backend/Code.gs`'yi yapıştır.
3. **Dağıt → Dağıtımları yönet → Düzenle (kalem) → Sürüm: Yeni sürüm → Dağıt.** Adres değişmez.

## Türkçe kelime sayfası
Apps Script editöründe `turkceSayfayiOlustur` fonksiyonunu bir kez **Çalıştır**:
`Kelimeler_TR` sayfası İngilizce sayfayla aynı sütun düzeniyle, örnek bir satırla oluşur.

| Sütun | İngilizce sayfa | Türkçe sayfa |
|---|---|---|
| A | Word | Kelime |
| B | A1 / A2 / B1 / B2 | KOLAY / ORTA / ZOR |
| C | Noun / Verb / Adj / Adv | İsim / Fiil / Sıfat / Zarf |
| D | Türkçe anlam (ipucu) | İngilizcesi (ipucu) |
| E–H | Tanım, eş, zıt, örnek cümle (`___` ile) | aynı |
| L, M, N | Kategori, Soru, Taboo (virgülle) | aynı |

Sayfa yokken Türkçe mod 36 yerleşik örnek kelimeyle çalışır (menüde uyarı görünür).

## Kelime listesi denetimi
`kelimeListesiniDenetle` (İngilizce) / `turkceListeyiDenetle` (Türkçe) sorunlu satırları **O sütununa** yazar:
tekrar eden kelime, boş soru, soruda `___` ya da "to to", boş Taboo, eksik örnek cümle, çok kelimeli girişler.
Liste değişikliği hemen yansısın istersen `onbellegiTemizle`.

## Yeni bir dil eklemek
`js/dil.js` içine bir paket (alfabe, seviyeler, yazılar, konuşma dili) + tabloda bir kelime sayfası
+ `Code.gs` içindeki `SAYFA.kelime` listesine bir satır.

## Skorlar
- Passaparola puanını **sunucu** hesaplar; süre bonusu sadece bütün harfler bitince verilir.
- İmkânsız değerler (26'dan fazla doğru, uzunluğu aşan puan) reddedilir; eski sahte kayıtlar tabloda görünmez.
- Liderlik tablosu dile ve moda (Geri Sayım / Kronometre) göre ayrılır; skor sayfalarına "Dil" sütunu eklenir.
