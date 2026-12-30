# Chute Route'u yayına alma rehberi

Sırayla git. Her aşama bir öncekine dayanır ve tek başına da işe yarar.

## 1. GitHub (yaklaşık 30 dakika)

1. [Git](https://git-scm.com) ve [Node.js 22 veya üstünü](https://nodejs.org) kur, GitHub hesabı aç.
2. `www/privacy.html` içindeki `YOUR-EMAIL-HERE` yerine iletişim e-postanı yaz. Depo herkese açık olacağı için kişisel adresin yerine bu iş için ayrı bir adres kullan.
3. github.com'da **New repository** de. Ad: `chute-route`, **Public**, README ekleme.
4. Proje klasöründe terminal aç, KULLANICI yerine kendi adını yazıp sırayla çalıştır:

   ```
   git init -b main
   git add .
   git commit -m "Chute Route 1.0.0"
   git remote add origin https://github.com/KULLANICI/chute-route.git
   git push -u origin main
   ```

5. **Settings > Pages > Source: GitHub Actions** seç. Sonra **Actions > Web > Run workflow** de.
6. Oyun `https://KULLANICI.github.io/chute-route/` adresinde açılır. Gizlilik politikan da `.../privacy.html` olur. İki adresi de mağazalar isteyecek.
7. Depo ana sayfasında **About** çarkına bas: oyun linkini ve `game`, `puzzle`, `javascript`, `canvas`, `capacitor` etiketlerini ekle.

**Lisans:** Lisans dosyası eklemezsen kod görünür ama başkası kullanamaz. Mağazaya çıkacak bir oyun için doğru tercih budur.

## 2. Gerçek oyuncu testi (1-2 hafta)

Web linkini en az 10 kişiye, mümkünse birkaçı yabancı, gönder. Açıklama yapma, izle. Şunları yaz: ilk nerede takıldı, hangi bölümde bıraktı, ertesi gün döndü mü? Bulduğun her sorunu GitHub'da **Issues** altına aç, düzelten commit'e `Fixes #3` gibi yaz. Bu geçmiş, iş başvurusunda en çok işine yarayacak şeydir.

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

## 5. Güncelleme çıkarma

1. `package.json` içindeki `version` değerini artır, `CHANGELOG.md`'ye ne değiştiğini yaz.
2. Commit'le, sonra `git tag v1.0.1` ve `git push --tags`. Web sürümü ve AAB kendiliğinden hazırlanır.
3. AAB'yi Play Console'a, yeni arşivi App Store Connect'e yükle.

## Para kazanma

İlk sürümde reklam ve satın alma yok. Önce insanlar geri dönüyor mu, onu ölç. Dönüyorlarsa sıradaki doğal adım isteğe bağlı ödüllü reklam (ek can, ipucu) ve tek seferlik "reklamsız" paketidir. Bunları eklersen gizlilik politikası ve mağazaların veri formları da değişmek zorunda.
