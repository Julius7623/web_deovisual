# Catatan performa

- Halaman dan aset statis dilayani melalui Cloudflare Static Assets. Permintaan API tetap menjalankan Worker.
- Daftar ulasan publik menggunakan cache per lokasi Cloudflare selama 30 detik. Browser dapat menggunakan hasil selama 20 detik. Ulasan yang baru disetujui atau dihapus dapat terlihat dengan sedikit jeda.
- Saat cache kosong, pembacaan daftar dan ringkasan dikirim ke D1 dalam satu batch. Jumlah baris yang dibaca tetap bergantung pada isi database.
- Cache mengurangi pembacaan D1, tetapi permintaan yang mencapai API tetap dihitung sebagai permintaan Worker.
- Aset CSS dan JavaScript memakai versi pada URL. Saat mengubah aset, perbarui parameter `v` pada kedua halaman HTML agar browser mengambil versi baru.
- Animasi perpindahan panel mendukung preferensi pengurangan gerakan perangkat.

## Pemeriksaan lokal

Jalankan `node --test tests/public-reviews.test.mjs` dengan Node.js 22.7 atau lebih baru. Pengujian memakai simulasi D1 dan cache. Perilaku cache dan kuota aktual perlu dipantau setelah deploy di Cloudflare.
