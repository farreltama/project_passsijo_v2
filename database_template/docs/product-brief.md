# Product Brief · BIONS — Invest, Learn, Connect

| Ringkasan | Isi |
| --- | --- |
| Tema | Perbankan (investasi saham ritel) |
| Produk BNI yang dikembangkan | BIONS by BNI Sekuritas, terhubung dengan wondr by BNI |
| Jenis ide | Integrasi produk BNI yang sudah ada |
| Awalan tabel | `BNS_` |
| Role | `CUSTOMER`, `STAFF`, `SYSTEM` (tugas staf lewat `BNS_ROLE`: MODERATOR, SUPPORT, RESEARCH_PUBLISHER, COMPLIANCE, TRADING_OPS, AI_OPS, SECURITY_OPS, ADMIN) |

## Fitur usulan

BIONS baru menggabungkan tiga hal dalam satu aplikasi:

- **Invest**: simulasi trading saham (paper trading) dengan aturan bursa yang realistis: lot, fraksi harga, batas auto reject, sesi, settlement T+2, biaya dan pajak.
- **Learn**: riset dan edukasi dari analis, dibantu asisten AI yang menjawab dari sumber yang disetujui dan menunjukkan sumbernya.
- **Connect**: komunitas investor dengan postingan terstruktur, pelaporan, moderasi dan banding.

Nasabah wondr by BNI bisa masuk dengan identitas wondr dan melihat ringkasan portofolio di wondr. Semua alur ini disimulasikan.

## Masalah dan pengguna

Investor pemula takut salah langkah dengan uang sungguhan, kesulitan memahami istilah seperti T+2, ARB atau lot, dan mudah terpengaruh postingan "pasti naik" di grup tidak resmi.

Pengguna utama:

- Nasabah BNI yang belum pernah berinvestasi.
- Investor BIONS yang ingin berlatih strategi.

Pengguna internal:

- Analis riset yang menerbitkan riset.
- Moderator komunitas.
- Tim support.
- Tim operasional dan AI.

## Fitur MVP

1. Login dengan role `CUSTOMER`, `STAFF`, `SYSTEM`. Tugas staf diberikan lewat grant berbatas waktu.
2. Pembukaan akun simulasi: pengajuan, profil risiko, persetujuan (bukan persetujuan broker sungguhan), dan verifikasi perangkat baru.
3. Persetujuan data: berbagi identitas wondr, tampilan portofolio di wondr, AI untuk portofolio, analitik opsional, pemasaran, dan syarat layanan.
4. Data pasar: saham, sektor, papan, notasi khusus, statistik harian, indeks, orderbook, dan suspensi.
5. Isi saldo dan tarik dana virtual dengan buku besar double-entry. Hasil jual tidak bisa dipakai sebelum settlement.
6. Order LIMIT: antre di luar sesi, eksekusi sebagian, batal, kedaluwarsa, status tidak pasti yang direkonsiliasi, dan settlement T+2.
7. Portofolio dan dokumen: posisi, snapshot nilai, konfirmasi transaksi, dan laporan bulanan dengan rincian biaya.
8. Riset: dokumen berversi, penulis dan pengungkapan konflik, ide trading, serta alur terbit dan koreksi.
9. Komunitas: topik, postingan terstruktur dan bersponsor, laporan, penyaringan otomatis, moderasi, banding, dan pembatasan berbatas waktu.
10. Asisten AI: jawaban berstruktur (fakta, perhitungan, interpretasi, batasan) dengan sitasi, saklar kemampuan, evaluasi, dan tinjauan feedback.
11. Support dan operasional: kasus dengan SLA, notifikasi, insiden, saklar layanan, audit, dan analitik agregat.
