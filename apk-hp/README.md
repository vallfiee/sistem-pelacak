# Aplikasi Android Radar Perangkat

Aplikasi Capacitor untuk berbagi lokasi secara sadar dengan Android Foreground Service dan notifikasi permanen. Pengguna dapat mematikan layanan di dalam aplikasi (PIN) atau melalui Android. Foto hanya diambil/dipilih setelah tombol laporan ditekan.

## Konfigurasi Supabase

1. Jalankan `schema.sql` dan siapkan admin sesuai [panduan dasbor](../web-laptop/README.md).
2. Dari Supabase **Project Settings > API**, salin Project URL (`SUPABASE_URL`) dan `anon`/publishable key (`SUPABASE_ANON_KEY`, bukan `service_role`).
3. Ganti placeholder di kedua file `web-laptop/config.js` dan `apk-hp/www/config.js` dengan nilai yang sama:

   window.RADAR_CONFIG = {
  supabaseUrl: "https://supabase.co",
  supabaseAnonKey: "sb_publishable_DPWkD5-ZlQegJnzPGh7jPw_H28zdsnS"
};


4. Buat akun Supabase terpisah untuk setiap HP. Persetujuan lokasi/background dan alarm dijelaskan di aplikasi saat pertama diaktifkan.

## Build APK di Windows / PowerShell

Pasang Node.js LTS, Android Studio + Android SDK (platform tools/build tools), dan JDK 17. Pastikan Android Studio telah mengunduh SDK yang sesuai dan `ANDROID_HOME` telah dikonfigurasi.

Jalankan dari folder workspace:

```powershell
Set-Location .\apk-hp
npm.cmd install
npm.cmd run build:web
npx.cmd cap add android
npm.cmd run build
npx.cmd cap open android
```

`npm run build:web` membundel plugin native dari `www/app.js`; `cap add android` membuat proyek Android; `npm run build` menyinkronkan web/plugin dan menyalin audio sirene ke assets native. Jika `android` sudah ada, jangan jalankan `cap add` lagi.

Di Android Studio, tunggu Gradle Sync, lalu pilih **Build > Build Bundle(s) / APK(s) > Build APK(s)**. APK debug tersedia di:

```text
apk-hp/android/app/build/outputs/apk/debug/app-debug.apk
```

Atau dari PowerShell:

```powershell
Set-Location .\apk-hp\android
.\gradlew.bat assembleDebug
```

Untuk APK distribusi privat, gunakan **Build > Generate Signed Bundle / APK**, pilih APK, buat/simpan keystore dengan aman, lalu build release. Jangan bagikan keystore atau password-nya.

Sesudah mengubah `www`, dari `apk-hp` jalankan `npm.cmd run build`. Di HP, instal APK, buka aplikasi, set PIN, masuk akun perangkat, centang persetujuan, lalu izinkan lokasi dan notifikasi. Untuk lokasi background, mulai foreground service saat aplikasi terlihat dan jangan force-stop aplikasi.

## Batasan Android penting

- Notifikasi yang terus-menerus menampilkan “Perlindungan Perangkat Aktif” selama background watcher aktif. Penolakan izin notifikasi menghentikan aktivasi watcher, agar lokasi tidak berjalan tanpa notifikasi yang dijanjikan.
- Android/OEM dapat menghentikan service, membatasi baterai, atau menunda jaringan. Plugin menerima update lokasi di background, tetapi WebView/network tidak menjamin pengiriman realtime setelah lama di background; ini bukan layanan setara Google Find My Device dan tidak ada jaminan lokasi setelah force-stop, uninstall, reboot, atau baterai mati.
- PIN melindungi pengaturan aplikasi saja, bukan kunci perangkat atau kontrol Android. Pemilik tetap dapat menghentikan/menghapus aplikasi dari Settings.
- Sirene hanya memakai audio standar perangkat dan dapat dibatasi volume, mode senyap, focus audio, atau kebijakan OS. Tombol “Hentikan bunyi peringatan” selalu tersedia saat Mode Hilang aktif.
- Foto tidak pernah diambil otomatis. Tombol laporan membuka kontrol kamera/pemilih media Android; pengguna memeriksa dan menekan kirim.

Dokumentasi: [plugin Background Geolocation](https://github.com/capacitor-community/background-geolocation), [Android foreground services](https://developer.android.com/develop/background-work/services/foreground-services), dan [izin notifikasi Android](https://developer.android.com/develop/ui/views/notifications/notification-permission).
