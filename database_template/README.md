# <Nama Ide> · ALP Database Group <nama-group>

Ide: `<nama ide>` · Tema: `Perbankan | E-commerce | Logistik | Others` · Awalan tabel: `<AWALAN>_` · Anggota: `<nama panggilan, peran>`

Repo ini berisi database ALP group dari sesi 21-23, dipresentasikan di akhir sesi 24, lalu diserahkan ke pengajar backend (Node.js/Express). Titik awalnya folder starter ide dari instruktur (`docs/product-brief.md`, `docs/erd.drawio.png`, `docs/data-dictionary.md`). Semua data simulasi: kode bertanda `SIM`, email `example.com`, tanpa data nasabah atau data internal bank.

Isi setiap bagian bertanda `TODO`. Hapus baris petunjuk (`> ...`) setelah bagian terisi.

## Alur project

Hasil tiap sesi masuk ke repo ini, lalu repo diserahkan ke sesi backend:

```mermaid
---
config:
  look: classic
  flowchart:
    wrappingWidth: 260
---
flowchart LR
  s21["Sesi 21<br/>Tahap 1<br/>ERD + data dictionary"]
  s22["Sesi 22<br/>Tahap 2<br/>tabel + data contoh"]
  s23["Sesi 23<br/>Tahap 3<br/>laporan + index"]
  s24["Sesi 24<br/>16.00<br/>presentasi group"]
  be["Sesi backend<br/>Node.js/Express"]
  s21 -->|data dictionary| s22
  s22 -->|tabel + data| s23
  s23 -->|README + bukti cek| s24
  s24 -->|repo group| be
  style s21 fill:#1C4587,color:#fff,stroke:#1C4587
  style s22 fill:#F06634,color:#fff,stroke:#F06634
  style s23 fill:#1C4587,color:#fff,stroke:#1C4587
  style s24 fill:#F06634,color:#fff,stroke:#F06634
  style be fill:#1C4587,color:#fff,stroke:#1C4587
```

## Masalah dan pengguna

> TODO sesi 21: ringkas dari `docs/product-brief.md` (masalah, pengguna, produk BNI), lalu sesuaikan dengan keputusan group. Instruksi ALP: ide terintegrasi dengan produk BNI yang sudah ada, atau menjadi lini bisnis baru BNI.

**Ide:** TODO

| Posisi ide | Isi |
| --- | --- |
| Jenis ide | `Integrasi produk BNI yang sudah ada` atau `Lini bisnis baru BNI` |
| Produk BNI yang dikaitkan | TODO (mis. wondr by BNI, wondr Merchant, BNIdirect bisnis, BNI Virtual Account, BNI Xpora) |
| Titik integrasi di database | TODO (tabel dan kolom yang mewakili integrasi, mis. `<AWALAN>_PAYMENTS.method`) |

Integrasi disimulasikan di database group dengan data `SIM`, tanpa API atau data nasabah sungguhan.

| Pengguna | Kebutuhan |
| --- | --- |
| TODO | TODO |

## Fitur MVP

> TODO sesi 21: salin dari `docs/product-brief.md` bagian Fitur MVP, lalu sesuaikan dengan backlog CP1 group. Setiap tabel di ERD harus dipakai minimal satu fitur.

1. Login dengan role `TODO`, `TODO`, `TODO`.
2. TODO

## Cara menjalankan

1. Pastikan container `oracle-alp` jalan (`docker ps` menunjukkan `(healthy)`).
2. Buka `db/00-run-all.sql` di VS Code, pasang koneksi `ALP_DEV @ FREEPDB1`, tekan **F5**.
3. Hasil akhir: `TODO` (salin tabel jumlah baris dari output 00-run-all.sql).
4. Test aturan data: `db/03-test-invalid.sql`, **F5**. Semua perintah harus ditolak.
5. Test transaksi: `db/06-transaksi.sql`, **F5**.

Isi folder `db/` dan urutan yang dipanggil `00-run-all.sql`:

```mermaid
---
config:
  look: classic
  flowchart:
    wrappingWidth: 260
---
flowchart TB
  run["00-run-all.sql · F5"]
  run -->|1| f01["01-ddl.sql<br/>tabel + constraint · sesi 22"]
  run -->|2| f02["02-seed.sql<br/>data contoh · sesi 22"]
  run -->|3| f04["04-test-data.sql<br/>test data · sesi 23"]
  run -->|4| f05["05-laporan.sql<br/>4 view · sesi 23"]
  run -->|5| f07["07-index.sql<br/>index · sesi 23"]
  subgraph sendiri["Dijalankan sendiri, tidak lewat 00-run-all.sql"]
    f03["03-test-invalid.sql<br/>harus ditolak · sesi 22"]
    f06["06-transaksi.sql<br/>COMMIT dan ROLLBACK · sesi 23"]
  end
  f04 ~~~ sendiri
  style sendiri fill:#EEF3FA,stroke:#1C4587,color:#1B3868
  style run fill:#1C4587,color:#fff,stroke:#1C4587
  style f01 fill:#1C4587,color:#fff,stroke:#1C4587
  style f02 fill:#1C4587,color:#fff,stroke:#1C4587
  style f04 fill:#F06634,color:#fff,stroke:#F06634
  style f05 fill:#F06634,color:#fff,stroke:#F06634
  style f07 fill:#F06634,color:#fff,stroke:#F06634
  style f03 fill:#1C4587,color:#fff,stroke:#1C4587
  style f06 fill:#F06634,color:#fff,stroke:#F06634
```

## ERD

> TODO sesi 21: gambar di bawah adalah `docs/erd.drawio.png`. Timpa dengan ERD starter dari folder ide, buka di VS Code (editor Draw.io), sesuaikan dengan fitur MVP group, simpan. Setiap perubahan dari starter dicatat di `docs/starter-changes.md`.

![ERD](docs/erd.drawio.png)

> TODO sesi 21: satu baris per relasi, dengan arti bisnisnya.

| Relasi | Arti |
| --- | --- |
| `<TABEL_PARENT> 1:N <TABEL_CHILD>` | TODO |

## Aturan data penting

> TODO sesi 22: minimal 3 aturan `CHECK`/`UNIQUE` yang bermakna bisnis.

| Aturan | Constraint | Alasan bisnis |
| --- | --- | --- |
| TODO | `ck_<awalan>_...` | TODO |

## Peta fitur → tabel → query

> TODO sesi 23: satu baris per fitur MVP. Kolom terakhir = endpoint yang nanti dibangun di sesi backend.

| Fitur MVP | Tabel | Query / pola | Endpoint usulan |
| --- | --- | --- | --- |
| Login + role | `<AWALAN>_APP_USERS` | `SELECT ... WHERE username = :u` | `POST /auth/login` |
| TODO | TODO | TODO | TODO |

## Laporan untuk dashboard

> TODO sesi 23: tempel hasil `SELECT * FROM <awalan>_lap_ringkasan` (ringkas), lalu hasil tiga view lain.

| View | Hasil |
| --- | --- |
| `<AWALAN>_LAP_TANPA_PASANGAN` | TODO |
| `<AWALAN>_CEK_VALIDASI` | 0 baris |
| `<AWALAN>_QUERY_UTAMA` | TODO |

## Pertanyaan bisnis

> TODO sesi 23: tiga pertanyaan yang dijawab view atau query group.

| Pertanyaan | Dijawab oleh |
| --- | --- |
| TODO | TODO |

## Bukti cek

> TODO sebelum presentasi: jalankan ketiga cek, tempel baris "Subtotal otomatis" dan hasil plan.

| Cek | Skor |
| --- | --- |
| `cek-erd.mjs` (sesi 21) | TODO / 80 |
| `cek-lab.sql` sesi 22 | TODO / 80 |
| `cek-lab.sql` sesi 23 | TODO / 80 |
| `00-run-all.sql` dua kali berturut-turut | TODO |
| Plan query utama | cost TODO → TODO (`INDEX RANGE SCAN` ...) |

## Alur presentasi (5 menit)

1. Masalah, ide dan produk BNI yang dikaitkan, fitur MVP (30 detik).
2. ERD: entity pusat, relasi, tabel user + role, perubahan dari starter beserta alasannya, satu aturan data penting.
3. Demo: `00-run-all.sql`, satu perintah dari `03-test-invalid.sql`, view `<awalan>_lap_ringkasan`.
4. Peta fitur: 2-3 endpoint pertama.

## Checklist sebelum presentasi

- [ ] `00-run-all.sql` jalan dua kali berturut-turut tanpa error, di laptop yang dipakai presentasi.
- [ ] ERD punya tabel user + role; ERD dan data dictionary sama dengan tabel di database.
- [ ] Bagian "Perubahan dari starter" di `docs/starter-changes.md` terisi.
- [ ] `03-test-invalid.sql` minimal 3 perintah ditolak, kode ORA dicatat di komentar.
- [ ] Empat view Lab 23 ada; `<awalan>_cek_validasi` 0 baris.
- [ ] Bagian "Bukti cek" terisi.
- [ ] Posisi ide terhadap produk BNI terisi dan titik integrasinya ada di ERD.
- [ ] Semua bagian `TODO` di README terisi.
