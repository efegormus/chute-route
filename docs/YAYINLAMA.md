# Chute Route'u yayına alma rehberi

Sırayla git. Her aşama bir öncekine dayanır ve tek başına da işe yarar.

## 1. GitHub (yaklaşık 30 dakika)

1. [Git](https://git-scm.com) ve [Node.js 22 veya üstünü](https://nodejs.org) kur, GitHub hesabı aç.
2. `www/privacy.html` içindeki `YOUR-EMAIL-HERE` yerine iletişim e-postanı yaz. Depo herkese açık olacağı için kişisel adresin yerine bu iş için ayrı bir adres kullan.
3. github.com'da **New repository** de. Ad: `chute-route`, **Public**, README ekleme.
4. Proje klasöründe terminal aç, efegormus yerine kendi adını yazıp sırayla çalıştır:

   ```
   git init -b main
   git add .
   git commit -m "Chute Route 1.0.0"
   git remote add origin https://github.com/efegormus/chute-route.git
   git push -u origin main
   ```

5. **Settings > Pages > Source: GitHub Actions** seç. Sonra **Actions > Web > Run workflow** de.
6. Oyun `https://efegormus.github.io/chute-route/` adresinde açılır. Gizlilik politikan da `.../privacy.html` olur. İki adresi de mağazalar isteyecek.
7. Depo ana sayfasında **About** çarkına bas: oyun linkini ve `game`, `puzzle`, `javascript`, `canvas`, `capacitor` etiketlerini ekle.

**Lisans:** Lisans dosyası eklemezsen kod görünür ama başkası kullanamaz. Mağazaya çıkacak bir oyun için doğru tercih budur.

## 2. Gerçek oyuncu testi (1-2 hafta)

1. En az 10 kişiye, mümkünse birkaçı yabancı, web linkini **sonuna `#playtest` ekleyerek** gönder: `https://efegormus.github.io/chute-route/#playtest`
2. Açıklama yapma. En az iki gün oynasınlar.
3. Sonunda oyunda **Settings > Copy play report** düğmesine basıp çıkan metni sana göndersinler. Metinde ad ya da kişisel bilgi yoktur, sadece hangi bölümün kaç kez oynandığı yazar.
4. Gelen metinleri alt alta `reports.txt` dosyasına yapıştır ve çalıştır: `node tools/playtest.mjs reports.txt`
   Linki ilk kez açan her yeni oyuncu rastgele A ya da B öğreticisine düşer. Araç iki grubu da karşılaştırır. Plan: `docs/EXPERIMENT.md`. **Oyunu yarıda bırakanlardan da rapor iste**, yoksa sonuç yanıltır.
5. Tablo şunları gösterir: hangi bölümde bıraktılar, kaç kez kaybettiler, ertesi gün döndüler mi? `reports.txt` dosyasını depoya koyma.

Bulduğun her sorunu GitHub'da **Issues** altına aç, düzelten commit'e `Fixes #3` gibi yaz. Bu geçmiş, iş başvurusunda en çok işine yarayacak şeydir.

## 3. Android

1. `capacitor.config.json` içindeki `appId` değerini değiştir, örneğin `com.adin.chuteroute`. **Yayından sonra değiştirilemez.** Commit'le ve gönder.
2. **Actions > Android > Run workflow** de. Bitince `chute-route-test-apk` dosyasını indir, telefonuna kur ve dene.
3. İmza anahtarını bir kez oluştur (Java gerekir):

   ```
   keytool -genkeypair -v -keystore release.jks -alias chute -keyalg RSA -keysize 2048 -validity 10000
   ```

   `release.jks` dosyasını ve parolayı güvenli bir yerde yedekle. **Depoya koyma.**
4. Dosyayı metne çevir. Mac/Linux: `base64 < release.jks | tr -d '\n'`. Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\release.jks"))`
5. **Settings > Secrets and variables > Actions** altına dört gizli değer ekle: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` (yani `chute`), `KEY_PASSWORD`.
6. Android iş akışını yeniden çalıştır. Bu kez `chute-route-play-aab` dosyası da çıkar.
7. [Play Console](https://play.google.com/console) hesabı aç (25 dolar, tek sefer). **Create app** de. Metinler `docs/STORE_LISTING.md`, görseller `docs/store/` içinde.
8. AAB'yi önce **Closed testing** kanalına yükle. Yeni kişisel hesaplarda en az 12 kişinin 14 gün kesintisiz kayıtlı kalması gerekir. 15-20 kişi çağır.
9. Süre dolunca **Apply for production** de, soruları yanıtla, onaydan sonra yayınla.

## 4. iPhone (Mac gerekir)

1. [Apple Developer Program](https://developer.apple.com/programs/) üyeliği al (yılda 99 dolar).
2. Mac'te Xcode 26 veya üstünü kur. Proje klasöründe: `npm install`, `npm run ios`, `npx cap open ios`.
3. Xcode'da **App > Signing & Capabilities** altında kendi **Team**'ini seç. Telefonunu bağla ve oyunu çalıştır.
4. [App Store Connect](https://appstoreconnect.apple.com)'te aynı `appId` ile yeni uygulama aç.
5. Xcode'da **Product > Archive**, sonra **Distribute App > App Store Connect** de.
6. **TestFlight** ile birkaç kişiye denet.
7. Metinleri, `docs/store/ios` görsellerini ve gizlilik adresini gir. App Privacy: **Data Not Collected**. İncelemeye gönder.

**Ret riski:** Apple, web sitesi gibi duran uygulamaları 4.2 maddesiyle reddedebilir. Bu oyun çevrimdışı çalışıyor, titreşim kullanıyor ve kendi içeriği var, ama onay garantisi yok. İnceleme notuna şunu yaz: *"This is a complete offline game. All levels, art and sound are inside the app. It does not load a website."*

## 5. Ödeme sistemi

Oyunda iki tek seferlik ürün var. Ürün kimlikleri iki mağazada da **birebir** şöyle olmalı:

| Kimlik | Ne açar? | Önerilen başlangıç fiyatı |
|---|---|---|
| `unlock_levels` | 40 bölümün tamamı | 1,99-2,99 dolar |
| `unlock_planes` | Bütün uçaklar | 1,99-2,99 dolar |

Fiyatı koda yazma. Oyun fiyatı mağazadan, oyuncunun kendi para biriminde okur.

**Önce bilgisayarında dene:** `npm start` ile oyunu `localhost` üzerinde aç. Orada para çekmeyen bir deneme mağazası çalışır, düğmelerde "Test" yazar. İnternetteki web sürümünde satış yoktur.

**Google Play**
1. Play Console'da **Payments profile** oluştur, banka ve vergi bilgilerini gir.
2. Uygulamayı bir test kanalına en az bir kez yükle. Ürünler ancak ondan sonra açılır.
3. **Monetize with Play > Products** altında iki tek seferlik ürünü oluştur, fiyatlandır ve **etkinleştir**.
4. **Settings > License testing** altına kendi Gmail adresini ekle. Böylece gerçek para ödemeden satın alıp iptal ederek denersin.

**App Store**
1. App Store Connect > **Business** altında **Paid Apps** sözleşmesini kabul et, banka ve vergi formlarını doldur. Sözleşme etkin olmadan ürünler oyuna gelmez.
2. Uygulamanın **In-App Purchases** bölümünde iki **Non-Consumable** ürün oluştur. Her biri için ad, açıklama, fiyat ve bir ekran görüntüsü istenir.
3. Xcode'da **Signing & Capabilities > + Capability > In-App Purchase** ekle.
4. **Users and Access > Sandbox** altında test hesabı aç ve telefonda onunla dene.
5. İlk ürünleri uygulamanın ilk sürümüyle **birlikte** incelemeye gönder.

**Yayından önce mutlaka dene:** satın alma, vazgeçme, uçak modunda açma, uygulamayı silip kurduktan sonra **Restore purchases**.

**Vergi:** Mağazalar komisyonunu kesip kalanını öder. Bu gelirin Türkiye'deki vergisi için bir mali müşavire danış.

## 6. Database ne zaman gerekir?

Bu oyun için ilk sürümde gerekmiyor. İlerleme telefonda, satın alımlar mağazada duruyor, günlük ve haftalık görevler tarihten üretiliyor. Büyük oyunların ise neredeyse hepsinde sunucu var, çünkü şu özellikler onsuz yapılamaz:

| Özellik | Sunucu gerekir mi? |
|---|---|
| Bölümler, seri, sandık, günlük ve haftalık görev | Hayır |
| Telefon değişince ilerlemenin gelmesi | Evet |
| Gerçek oyuncularla sıralama ve yarış | Evet |
| Takım, sohbet, can gönderme | Evet |
| Mağaza güncellemesi olmadan bölüm veya etkinlik değiştirme | Evet |
| Oyuncuların nerede bıraktığını toplu ölçme | Evet (hazır servis yeter) |

Önerilen sıra: 1) oyuncu testi raporu, 2) hazır ölçüm servisi, 3) bulut kaydı ve günlük sıralama. Üçüncü adım için Supabase veya Firebase yeterli. Her biri gizlilik politikasını ve mağaza veri formlarını değiştirir.

## 7. Güncelleme çıkarma

1. `package.json` içindeki `version` değerini artır, `CHANGELOG.md`'ye ne değiştiğini yaz.
2. Commit'le, `git push` de, sonra `git tag v1.0.1` ve `git push --tags`. Web sürümü ve AAB kendiliğinden hazırlanır.
3. AAB'yi Play Console'a, yeni arşivi App Store Connect'e yükle.

## 8. Sonraki gelir adımı

Önce insanlar geri dönüyor mu, onu ölç. Dönüyorlarsa isteğe bağlı ödüllü reklam (ek can, ipucu) eklenebilir. Reklam eklersen gizlilik politikası ve mağazaların veri formları da değişmek zorunda.
