# Batasan dan pemeriksaan ekspor

Ekspor native berhasil menghasilkan 74 frame HTML, 74 preview PNG, dan 121 aset vector. HTML menyertakan gambar secara embedded dan 333 tautan internal. Pemeriksaan target tautan tidak menemukan ID tujuan yang hilang.

Peringatan exporter FigCraft

- left out: scrolling (screens show at their own size)
- left out: transitions (screens change instantly)

Prototipe HTML menampilkan frame pada ukuran desain. Navigasi klik dapat digunakan, sementara scrolling internal dan transisi native perlu diperiksa dalam FigCraft. Pada viewport yang kecil, gunakan browser desktop atau zoom out agar seluruh frame terlihat. Interaksi dan respons backend dalam desain merupakan contoh simulasi.

Snapshot terbaru melaporkan 0 embedded images dan 0 named text styles, dengan 41 variables. Logo PNG asli disertakan terpisah dari folder aset proyek. Pada preview Beranda, simbol logo di sisi kiri sapaan tidak terlihat. Tim dapat merujuk logo pada `04-Assets` saat implementasi. Layer editable dan snapshot desain diteruskan sesuai sumber tersimpan.

Pemeriksaan paket mencakup kesesuaian hash sumber, keberadaan seluruh preview, parsing JSON tokens, gambar embedded, dan target tautan internal HTML. Preview Beranda diperiksa secara visual. Semua perjalanan belum diuji manual satu per satu di browser.
