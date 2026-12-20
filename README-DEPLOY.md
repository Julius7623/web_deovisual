# Deo Visual: web + ulasan (Cloudflare Worker + D1)

Isi folder:
- `public/`  : seluruh website (index.html, assets, content, foto) dan halaman admin `/admin`
- `worker/`  : API ulasan (Cloudflare Worker)
- `schema.sql` : tabel database ulasan
- `wrangler.jsonc` : konfigurasi deploy

Semua gratis di paket Cloudflare Free. Batas harian D1: 5 juta baca dan 100 ribu tulis; Worker: 100 ribu request per hari.

## Deploy (sekali saja, butuh Node.js)

Jalankan di folder ini:

1. `npx wrangler login`
2. `npx wrangler d1 create deovisual-reviews`
   Salin `database_id` yang muncul ke `wrangler.jsonc` (ganti tulisan GANTI_DENGAN_ID...).
3. `npx wrangler d1 execute deovisual-reviews --remote --file=schema.sql`
4. `npx wrangler deploy`
5. Atur kata sandi admin (minimal 16 karakter, acak dan panjang):
   `npx wrangler secret put ADMIN_TOKEN`
   Opsional: `npx wrangler secret put IP_SALT` (teks acak, untuk menyamarkan IP pengirim)

Nama Worker di `wrangler.jsonc` ("teswebdeo") harus sama dengan bagian depan alamat workers.dev-mu. Kalau beda, ganti.

## Cara kerja
- Klien membuka `https://alamatmu/#ulasan` (kirim link ini lewat WhatsApp setelah acara), isi nama, bintang, ulasan.
- Ulasan masuk antrean. **Belum tampil** sampai kamu setujui.
- Buka `https://alamatmu/admin`, masukkan ADMIN_TOKEN, lalu Setujui / Sembunyikan / Hapus.
- Setelah ada minimal 1 ulasan yang disetujui, bagian "Ulasan" tampil otomatis di web untuk semua pengunjung, lengkap dengan rata-rata bintang.

## Perlindungan spam yang sudah ada
Maksimal 2 ulasan per orang per hari, maksimal 20 ulasan per jam untuk seluruh web, tautan ditolak, kolom jebakan untuk bot, hanya menerima kiriman dari web sendiri, dan IP disimpan hanya dalam bentuk hash.

## Uji di komputer sendiri (opsional)
1. `npx wrangler d1 execute deovisual-reviews --local --file=schema.sql`
2. Buat file `.dev.vars` berisi `ADMIN_TOKEN=sandi-uji-yang-panjang-123`
3. `npx wrangler dev`

## Hanya mau web statis (tanpa ulasan)?
Unggah isi folder `public/` saja seperti biasa. Bagian Ulasan otomatis tersembunyi bila API tidak ada.

## Deploy lewat dashboard Cloudflare + GitHub (tanpa wrangler di komputer)
Zip tidak bisa diunggah langsung ke dashboard untuk proyek ini, karena ada Worker dan database. Pakai GitHub:
1. Buat database: dashboard Cloudflare > Storage & databases > D1 > Create database, nama `deovisual-reviews`. Salin Database ID-nya.
2. Buka tab Console pada database itu, tempel isi `schema.sql`, lalu jalankan.
3. Buat repo GitHub (private boleh), unggah semua isi folder ini (hasil ekstrak zip, bukan zip-nya). Di GitHub, buka `wrangler.jsonc`, ganti `GANTI_DENGAN_ID_DARI_PERINTAH_d1_create` dengan Database ID, lalu commit.
4. Dashboard > Workers & Pages > Worker `teswebdeo` > Settings > Builds > Connect, pilih repo tadi, biarkan pengaturan bawaan. Setiap commit akan otomatis di-deploy.
5. Di Worker yang sama: Settings > Variables and Secrets > Add, Type: Secret, Name `ADMIN_TOKEN`, isi dengan sandi panjang (minimal 16 karakter). Itu sandi untuk halaman `/admin`.

## Mengelola ulasan (untuk admin)
1. Buka `https://alamat-webmu/admin` dan masukkan kata sandi admin (nilai `ADMIN_TOKEN` di Cloudflare).
2. Tab **Menunggu** berisi ulasan baru yang belum tampil di web. Tekan **Tampilkan di web** kalau sudah sesuai, atau **Jangan tampilkan** kalau tidak pantas.
3. Tab **Tampil** berisi ulasan yang sedang tampil di web, tab **Tersembunyi** berisi ulasan yang disembunyikan (masih tersimpan dan bisa ditampilkan lagi).
4. **Hapus** menghapus ulasan selamanya, dan selalu meminta konfirmasi dulu.
5. Centang "Ingat saya di perangkat ini" supaya tidak perlu mengetik kata sandi lagi di HP sendiri.

Cara memastikan halaman admin sudah versi terbaru: di bagian bawah halaman harus tertulis **"Versi panel 3"**.
Kalau tidak tertulis, berarti deploy terbaru belum aktif atau browser masih menyimpan file lama. Tunggu build Cloudflare selesai, lalu muat ulang paksa (Ctrl+Shift+R di komputer, atau tutup lalu buka lagi tab-nya di HP).

## Batas isi kolom teks
- Ulasan: minimal 10 dan maksimal 500 karakter.
- Catatan pada form pesan: maksimal 300 karakter.
Kolom membesar otomatis mengikuti isi, dan jumlah karakter ditampilkan di bawahnya.
