# Dasbor Radar & Jebakan Perangkat

Dasbor web statis untuk perangkat yang didaftarkan dan disetujui pemiliknya. Lokasi dibagikan melalui aplikasi Android dengan persetujuan yang jelas. Foto laporan bersifat opsional dan harus dipilih serta dikirim oleh pengguna HP.

## Setup

1. Buat proyek Supabase Free, lalu jalankan `schema.sql` dari root workspace di SQL Editor.
2. Buat akun admin dan akun pengguna perangkat di Supabase Authentication.
3. Ambil UUID akun admin dari Authentication > Users, lalu jalankan:

   ```sql
   insert into public.admins (user_id) values ('UUID-AKUN-ADMIN');
   ```

4. Di `web-laptop/config.js`, isi `supabaseUrl` dengan nilai `SUPABASE_URL` dan `supabaseAnonKey` dengan `SUPABASE_ANON_KEY` (publishable/anon key) dari **Project Settings > API**:

   ```js
   window.RADAR_CONFIG = {
     supabaseUrl: "https://PROJECT_ID.supabase.co",
     supabaseAnonKey: "eyJ..."
   };
   ```

   Jangan pernah menaruh `service_role` key di kode browser.
5. Sajikan folder lewat server statis (misalnya Live Server di VS Code) atau deploy `web-laptop` ke Netlify. Jangan buka `index.html` sebagai `file://`.
6. Masuk dengan akun admin. Perangkat tampil setelah pemilik login, menyetujui berbagi lokasi, dan mengizinkan izin Android.

## Cakupan dan batasan

- Admin dapat melihat perangkat, breadcrumb 24 jam, baterai/online, laporan sukarela, serta membuat/menghapus zona aman.
- Mode Hilang menyampaikan peringatan layar dan sirene standar yang dapat dihentikan. Tidak ada pemaksaan volume atau pengambilan kamera otomatis.
- Geofence diperiksa di dasbor saat menerima posisi baru; peringatan suara memerlukan dasbor aktif dan izin audio browser.
- Lokasi dan rute adalah data sensitif. Batasi akun admin, tinjau retensi data, dan bagikan hanya dengan persetujuan pengguna perangkat.
