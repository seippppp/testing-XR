# NARA Rescue — prototipe first person

Halaman utama sekarang menjalankan latihan yang dapat dimainkan. Viewer aset sebelumnya tersedia di `model-viewer.html`. Semua berjalan lokal dengan A-Frame 1.7.1 yang sudah disimpan dalam proyek, tanpa backend atau layanan percakapan.

## Mainkan

Jalankan `npm start` dan buka http://localhost:8080. Pilih lokasi awal, lalu **Main di layar** atau **Masuk VR**. Berjalanlah dengan WASD di layar atau stik kiri di headset. Lantai, tangga, dan dinding mengikuti geometri gedung.

Dari lantai 3, turuni tangga barat menuju IF 104 di lantai 1. Ambil APAR di dinding kanan kelas dengan **E** atau laser controller. Di koridor timur, arahkan ke dasar api yang menutupi jalan lalu tahan Spasi atau trigger kanan. Setelah api padam, lintasi koridor dan capai titik kumpul. Jika APAR kosong, kembali ke dudukannya untuk mengisi ulang. Waktu dan hasil misi ditampilkan setelah selesai.

Pilihan audio dan efek ringan tersedia di **Kontrol & pengaturan**. Audio mencakup alarm, api, reruntuhan, dan panduan suara Nara dalam bahasa Indonesia.

## VR

Untuk demo kabel, jalankan `npm start` pada komputer. Aktifkan Developer Mode di Quest, hubungkan kabel USB data, lalu izinkan USB debugging dari dalam headset. Jalankan `npm run quest` di terminal kedua. Perintah ini membuka game dalam Meta Quest Browser melalui terowongan USB ke localhost komputer. Tetap sambungkan kabel selama demo. Untuk komputer lain, pasang Android SDK Platform Tools dan pastikan `adb` tersedia. Untuk demo tanpa kabel, sajikan folder proyek melalui HTTPS tepercaya dan buka alamatnya di headset.

Tekstur teraso, kayu, plester, rumput, dan panorama cahaya disimpan di `assets/surfaces`. Detail kursi, jendela, AC, serta perlengkapan ruang dapat diedit di `blender/if104-details.blend` dan diekspor ke `assets/models/if104-details.glb`. Interior merupakan interpretasi untuk latihan.

- Pilih Masuk VR atau tombol VR A-Frame. Browser yang tidak mendukung immersive-vr tetap dapat menggunakan mode layar.
- Mulai/Jeda/Lanjut/Bantu/Ulang/Audio tersedia di panel dalam scene, tidak memerlukan DOM overlay.
- Gerakkan stik kiri untuk berjalan dan stik kanan ke samping untuk snap turn 30 derajat. A/X memberi bantuan, B/Y menjeda.
- Arahkan laser ke APAR dan tekan trigger untuk mengambilnya. Saat APAR di tangan, arahkan controller kanan ke api dan tahan trigger kanan untuk menyemprot.
- Semua model dipertahankan pada skala lingkungan, bukan skala miniatur. Posisi rig berada di lantai; pose kepala berasal dari headset.

Controller, tinggi kamera fisik, panel VR, kenyamanan, serta target 72 Hz di Quest 2/3 **belum diuji pada perangkat nyata**. Mode ini merupakan implementasi awal yang memerlukan pengujian tim, bukan klaim siap produksi.

## Perubahan lingkungan dan batas simulasi

GLB referensi tetap utuh. Saat latihan, hanya objek IF_104 disembunyikan dan diganti interior latihan buatan: dinding, plafon, meja, lampu, papan, dan pintu yang dapat dibuka. Hal ini diperlukan karena model kiosk mempunyai pintu kelas yang tertutup secara geometris dan tidak menyediakan interior latihan yang lengkap. Geometri baru adalah interpretasi untuk prototipe pada footprint ruang, bukan hasil pengukuran interior nyata.

Beberapa permukaan berjalan yang tidak lengkap pada model overview dilengkapi strip lantai prosedural. Model referensi ditampilkan dengan material lebih matte saat latihan. Viewer tetap menggunakan GLB asli. Nara, rambu, penghalang, api, asap, dan penanda titik kumpul adalah overlay terpisah.

Navigasi memakai permukaan dan dinding model tiga lantai agar pemain tidak menembus batas ruang, meja, pintu tertutup, atau blokade. Ini bukan mesin fisika, capsule collider seluruh gedung, atau navmesh umum. Hanya area skenario yang dapat dijelajahi. Di VR, stik menggerakkan rig; gerak fisik kepala mengikuti pelacakan headset, bukan collision tubuh virtual. Gunakan batas ruang fisik headset.

Koridor pusat rute sudah diperiksa dengan raycast terhadap GLB pada tinggi 1,25 unit: keempat segmen utama tidak memotong geometri pada pemeriksaan itu. Probe ini tidak memvalidasi seluruh volume tubuh, skala nyata, prosedur kebakaran, atau persetujuan rute. Hasil disimpan pada `docs/navigation-probes.json`; perintah pengulangannya ada di `tools/inspect_navigation.py`.

Rute, label keluar, dan titik kumpul merupakan **rute latihan prototipe yang belum disahkan staf gedung**. Api/asap adalah efek visual, tanpa simulasi fisika, paparan, atau prediksi kebakaran. Model sumber IF-Kiosk masih memiliki status izin pemakaian ulang yang belum terverifikasi. Jangan menyebut hasil ini digital twin terukur atau petunjuk darurat resmi.

## Struktur untuk pengembangan tim

| Berkas | Fungsi |
|---|---|
| `index.html` | Halaman game, rig kamera, controller, UI layar dan UI dalam VR |
| `src/game.js` | Interaksi A-Frame, interior latihan, efek, alarm, Nara, checkpoint, pause/restart |
| `src/scenario-core.mjs` | Koordinat area berjalan, penghalang meja, pemeriksaan gerak/teleport dan urutan checkpoint |
| `src/game.css` | Menu, HUD, debrief, kontrol sentuh |
| `src/scenario.test.mjs` | Pengujian logika pintu, pembatasan rute, meja dan progres |
| `model-viewer.html` | Viewer model lengkap/tiap lantai sebelumnya |

Ubah rute dan koordinat setelah walkthrough dengan staf. Pertahankan model referensi dan lapisan latihan terpisah. Hindari menghapus geometri GLB untuk membuat jalan pintas.

## Verifikasi 1 November 2026

`npm test`: pengujian meliputi pintu tertutup/terbuka, konektivitas jalur alternatif, penolakan shortcut/blokade, penghalang meja, urutan checkpoint, pause, reset state, serta bidikan dan isi APAR. Pemeriksaan sintaks JavaScript lulus.

Pengujian browser desktop: Mulai → berjalan ke pintu → E → keluar kelas → koridor barat → sisi keluar → titik kumpul berhasil mencapai checkpoint 4/4 dan dialog debrief. Kontrol jeda/lanjut, bantuan, mulai ulang, dan pemuatan versi akhir diperiksa melalui UI. Bukti visual tersedia di `preview/game-complete.png` dan `preview/game-first-person.png`.

Pengujian headset dan uji sentuh di perangkat fisik belum dilakukan. Evaluasi pengguna, skor belajar, speech input, prosedur yang disahkan, dan profiling performa tetap merupakan pekerjaan tahap berikutnya pada README.


## Eksterior kampus

Model sumber tersedia di `blender/campus-exterior.blend`. Game memuat `assets/models/campus-exterior.glb` bersama ketiga lantai. Atap mengikuti orientasi denah pada foto referensi. Dua sayap memanjang mengapit lapangan, sedangkan sayap penghubung berada di sisi kanan foto. Plaza Supeno memakai model gedung yang sudah ada, dengan lantai dasar sejajar lapangan pada Y −1,15. Parkiran motor berada di sisi atas foto dan parkiran mobil di sisi bawah.

Selasar lantai satu berada pada Y sekitar 0,21 dan dasar lapangan pada Y −1,15. Kemiringan di tepi lapangan menghubungkan kedua permukaan. Beda elevasi 1,36 m, bentuk atap, vegetasi, serta jumlah dan susunan kendaraan merupakan interpretasi untuk demo. Sebanyak 25 pohon mengelilingi lapangan. Tajuknya mencapai lantai tiga. Titik bernama `TreeFire_*` di Blender mengikat efek api ke pohon saat simulasi aktif.

APAR menyemprotkan partikel serbuk dari nosel. Api misi koridor, titik api lain di gedung, dan setiap pohon mempunyai tingkat kebakaran tersendiri. Semburan terarah mengurangi nyala dan asap titik yang terkena. Setelah api misi padam, pemain dapat terus menggunakan sisa APAR untuk titik lain sebelum mencapai titik kumpul. Mulai ulang mengembalikan seluruh sumber api.
