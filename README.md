# Ayet Kıraat

Kur'an-ı Kerim'deki 114 sure ve 6.236 ayetin tamamıyla etkileşimli kıraat ve okunuş alıştırması yapabileceğiniz web ve Android uygulaması.

## GitHub Pages (HTTPS) Üzerinden Yayına Alma

Projede **GitHub Pages** iş akışı (`.github/workflows/deploy-github-pages.yml`) hazırdır:

1. Değişiklikleri GitHub deponuza (`main` veya `master` dalına) gönderin.
2. GitHub deponuzda **Settings → Pages → Build and deployment → Source** seçeneğini **GitHub Actions** olarak seçin.
3. **Actions → Deploy to GitHub Pages** iş akışı tamamlandığında uygulamanız `https://<kullanici-adi>.github.io/<depo-adi>/` adresinde HTTPS ile yayına girer.

## GitHub Üzerinden Otomatik Android APK Oluşturma

Projede **Capacitor** ve **GitHub Actions** (`.github/workflows/build-android-apk.yml`) hazır olarak yapılandırılmıştır.

### 1. APK Oluşturma ve İndirme (Ek Ayar Gerektirmez)

1. Bu projeyi GitHub'da bir depoya (`main` veya `master` dalına) yükleyin.
2. GitHub deponuzda **Actions** sekmesine girin.
3. **Build Android APK** iş akışı otomatik olarak çalışacaktır (dilerseniz **Run workflow** ile manuel de tetikleyebilirsiniz).
4. İşlem tamamlandığında sayfanın altındaki **Artifacts** bölümünden **AyetKiraat-APK** dosyasını indirin.
5. ZIP içindeki `AyetKiraat-debug.apk` dosyasını Android telefonunuza doğrudan kurabilirsiniz.

### 2. Sürüm (Release) Oluşturma

Bir sürüm etiketi (`git tag v1.0.0 && git push origin v1.0.0`) gönderdiğinizde APK otomatik olarak GitHub **Releases** sayfasına da eklenir.

### 3. İsteğe Bağlı: İmzalı Release APK

Google Play veya imzalı dağıtım için `AyetKiraat-release.apk` üretmek isterseniz GitHub deponuzda **Settings → Secrets and variables → Actions** altına şu 4 gizli anahtarı ekleyin:

- `ANDROID_KEYSTORE_BASE64`: `.jks` keystore dosyasının Base64 içeriği
- `ANDROID_KEYSTORE_PASSWORD`: Keystore parolası
- `ANDROID_KEY_ALIAS`: Anahtar takma adı (alias)
- `ANDROID_KEY_PASSWORD`: Anahtar parolası

## Yerel Geliştirme

```bash
npm install
npm run dev
```
