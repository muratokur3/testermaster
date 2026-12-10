# TesterMaster CSV formatı

Uygulama: `index.html` dosyasını Chrome veya Edge ile aç. CSV dosyası açılınca her işaretlemede aynı dosyanın üstüne otomatik kaydedilir.

## Sütunlar

| Sütun | Kim doldurur | Açıklama |
|---|---|---|
| senaryo | AI | Test senaryosunun adı. Aynı senaryonun adımları alt alta. |
| adim | AI | Senaryo içindeki adım numarası (1, 2, 3…) |
| baslik | AI | Adımın kısa başlığı |
| ne_yapilacak | AI | Yapılacak eylem. Birden fazlaysa hücre içinde alt alta. |
| veri | AI | `Etiket=Değer \| Etiket=Değer`. Her değere ayrı kopyala butonu çıkar. |
| beklenen | AI | Doğru çalışırsa ne görülmeli |
| beklenmeyen | AI | Hata sayılacak durumlar |
| durum | Uygulama | basarili / basarisiz / atlandi |
| kritiklik | Uygulama | dusuk / orta / yuksek / kritik |
| neden | Uygulama | Başarısız veya atlandı notu |
| tarih | Uygulama | İşaretlenme zamanı (YYYY-AA-GG SS:DD) |

Ayraç virgül veya noktalı virgül olabilir, dosya UTF-8 olmalı. Fazladan sütunlar korunur.

## AI prompt'u

Aşağıdaki metni olduğu gibi AI'a ver, en alttaki bölüme test edilecek özelliği yaz.

```text
Sen deneyimli bir yazılım test uzmanısın. En alttaki özellik için manuel test adımlarını CSV formatında yaz.

ÇIKTI KURALLARI
1. Sadece CSV ver. Açıklama, giriş cümlesi veya kod bloğu işareti ekleme.
2. İlk satır tam olarak şu başlık satırı olsun:
senaryo,adim,baslik,ne_yapilacak,veri,beklenen,beklenmeyen,durum,kritiklik,neden,tarih
3. Her satır TEK bir test adımıdır. Adımları uygulanacak sırayla yaz.
4. Ayraç virgüldür. Virgül, çift tırnak veya satır sonu içeren hücreyi çift tırnak içine al. Hücre içindeki çift tırnağı iki çift tırnak ("") olarak yaz.
5. Sütunlar:
   - senaryo: Adımın ait olduğu test senaryosunun kısa adı (ör. Giriş - Hatalı şifre). Aynı senaryonun adımları alt alta ve birebir aynı adla yazılır.
   - adim: Senaryo içindeki adım numarası; her senaryoda 1'den başlar.
   - baslik: Adımın kısa ve net başlığı (en fazla 8 kelime).
   - ne_yapilacak: Testçinin yapacağı eylem, emir kipiyle (tıkla, yaz, seç). Birden fazla alt eylem varsa her birini hücre içinde ayrı satıra yaz.
   - veri: Adımda kullanılacak test verisi. Biçim: Etiket=Değer. Birden fazla veri " | " ile ayrılır. Ör: E-posta=kullanici@ornek.com | Şifre=Test123! . Değer kopyalanıp doğrudan yapıştırılacak; değere açıklama veya tırnak ekleme, değerin içinde | kullanma. Veri yoksa boş bırak.
   - beklenen: Adım doğru çalışırsa ne görülmeli; somut ve gözle doğrulanabilir (ekrandaki metin, açılan sayfa, değişen değer).
   - beklenmeyen: Hata sayılacak durumlar (hata mesajı, yanlış sayfa, değişmeyen değer). Yoksa boş bırak.
   - durum, kritiklik, neden, tarih: BOŞ bırak; bunları testçi dolduracak.
6. Olumlu senaryoların yanında olumsuz senaryoları da (hatalı veri, boş alan, sınır değerler, yetkisiz erişim) ayrı senaryolar olarak ekle.

ÖRNEK
senaryo,adim,baslik,ne_yapilacak,veri,beklenen,beklenmeyen,durum,kritiklik,neden,tarih
Giriş - Başarılı,1,Giriş sayfasını aç,Tarayıcıda giriş adresine git,Adres=https://demo.ornek.com/giris,E-posta ve şifre alanları olan giriş formu açılır,Sayfa boş gelir veya hata sayfası görünür,,,,
Giriş - Başarılı,2,Bilgileri girip giriş yap,"E-posta alanına e-postayı yaz
Şifre alanına şifreyi yaz
Giriş Yap butonuna tıkla",E-posta=kullanici@ornek.com | Şifre=Gizli123!,"Ana sayfa açılır, sağ üstte ""Merhaba Kullanıcı"" yazar",Hata mesajı çıkar veya giriş formunda kalınır,,,,

TEST EDİLECEK ÖZELLİK
<buraya özelliği, ekranı ve kabul kriterlerini yaz>
```
