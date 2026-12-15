# NARA Rescue — prototipe first person

Halaman utama sekarang menjalankan latihan yang dapat dimainkan. Viewer aset sebelumnya tersedia di `model-viewer.html`. Semua berjalan lokal dengan A-Frame 1.7.1 yang sudah disimpan dalam proyek, tanpa backend atau layanan percakapan.

## Mainkan

Jalankan `npm start` dan buka http://localhost:8080. Pilih lokasi awal, lalu **Main di layar** atau **Masuk VR**. Berjalanlah dengan WASD di layar atau stik kiri di headset. Lantai, tangga, dan dinding mengikuti geometri gedung.

Pilih lantai awal dan level evakuasi. Game memilih ruang awal di lantai tersebut. Jika mulai di IF 104, dekati pintu kaca dan tekan **E** untuk membukanya. Ikuti panah pada level 1 atau panduan Nara pada level 2 dan 3. Di level 3, ambil APAR dari dudukan di koridor dengan **Q** atau laser controller. Tujuan akhir latihan ada di pintu keluar menuju parkiran motor atau mobil.

Pilihan audio dan efek ringan tersedia di **Kontrol & pengaturan**. Audio mencakup alarm, api, reruntuhan, dan panduan suara Nara dalam bahasa Indonesia.

## VR

Untuk demo kabel, jalankan `npm start` pada komputer. Aktifkan Developer Mode di Quest, hubungkan kabel USB data, lalu izinkan USB debugging dari dalam headset. Jalankan `npm run quest` di terminal kedua. Perintah ini membuka game dalam Meta Quest Browser melalui terowongan USB ke localhost komputer. Tetap sambungkan kabel selama demo. Untuk komputer lain, pasang Android SDK Platform Tools dan pastikan `adb` tersedia. Untuk demo tanpa kabel, sajikan folder proyek melalui HTTPS tepercaya dan buka alamatnya di headset.

Tekstur teraso, kayu, plester, rumput, dan panorama cahaya disimpan di `assets/surfaces`. Detail AC, sakelar, dan rumah lampu IF 104 dapat diedit di `blender/if104-details.blend` dan diekspor ke `assets/models/if104-details.glb`. Interior merupakan interpretasi untuk latihan.

- Pilih Masuk VR atau tombol VR A-Frame. Browser yang tidak mendukung immersive-vr tetap dapat menggunakan mode layar.
- Mulai/Jeda/Lanjut/Bantu/Ulang/Audio tersedia di panel dalam scene, tidak memerlukan DOM overlay.
- Gerakkan stik kiri untuk berjalan dan stik kanan ke samping untuk snap turn 30 derajat. A/X memberi bantuan, B/Y menjeda.
- Arahkan laser ke APAR dan tekan trigger untuk mengambilnya. Saat APAR di tangan, arahkan controller kanan ke api dan tahan trigger kanan untuk menyemprot.
- Semua model dipertahankan pada skala lingkungan, bukan skala miniatur. Posisi rig berada di lantai; pose kepala berasal dari headset.

Controller, tinggi kamera fisik, panel VR, kenyamanan, serta target 72 Hz di Quest 2/3 **belum diuji pada perangkat nyata**. Mode ini merupakan implementasi awal yang memerlukan pengujian tim, bukan klaim siap produksi.

## Perubahan lingkungan dan batas simulasi

Game memuat gedung lengkap `if-building.glb` dari model TC yang sama dengan [XThinct/IF-Kiosk](https://github.com/XThinct/IF-Kiosk/tree/8b3f06126f90fdf03bde9d048971b365a72bcfdc/frontend/public/models). Bentuk kedua sayap, tinggi dinding selasar, jendela, lantai atap, ruang SPMB Jatim dan SPMB Surabaya mengikuti model tersebut. Skenario evakuasi tetap dimulai di lantai 1–3. Lantai 4 hanya melengkapi bangunan. [Panduan aset](ASSET-GUIDE.md) mencatat sumber dan versi model.

Perabot lantai 1 mengikuti foto IF 113 dan IF 107. Sebelas kelas menggunakan 333 kursi kayu dengan meja tulis di sisi kanan dan rak di bawah dudukan. Di IF 107 terdapat 22 meja cokelat dengan sudut melengkung dan 16 meja trapesium terang, masing-masing dengan kursi berlapis kain. Jumlah dan letak perabot mengikuti denah simulasi. Jalur ke pintu dan APAR tetap terbuka.

Di IF 107, meja dan kursi menghadap dua TV di depan kelas, membelakangi kedua pintu. Dinding kelas menutup jendela pada model sumber. IF 104 mempertahankan susunan kursi semula. Di kelas lainnya, kursi menghadap dinding samping terdekat dari pintu. Untuk IF 105, posisi pintu pertama di denah menjadi acuan.

[IF 113](../preview/if-kiosk-if113.jpg) · [IF 101](../preview/if-kiosk-if101.jpg) · [Dua TV IF 107](../preview/if-kiosk-if107.jpg) · [Meja cokelat IF 107](../preview/if-kiosk-if107-cokelat.jpg) · [Meja trapesium IF 107](../preview/if-kiosk-if107-trapesium.jpg) · [Lorong IF 104](../preview/if-kiosk-if104.jpg)

Di lantai 2, setiap set perabot dosen terdiri dari meja kayu terang berlaci, satu kursi putar krem bersandaran tinggi di belakang meja, dan dua kursi tamu hitam di depan. Meja digeser ke samping agar pintu dan jalur keluar tetap lapang. IF 217A, IF 217B, IF 223, dan IF 224 masing-masing memuat dua set karena luasnya sekitar dua kali ukuran kubikel biasa.

Total 39 set tersebar di 34 ruang bernomor dan satu kubikel kaca bernama `Ruang_Sebelah_225`. Penomoran mengikuti model TC yang langsung beralih dari IF 218 ke IF 222. IF 217B, IF 218, dan kubikel kaca dapat dimasuki dari lorong, tetapi tidak termasuk ruang awal latihan.

[IF 201](../preview/if-kiosk-if201.jpg) · [IF 210](../preview/if-kiosk-if210.jpg) · [IF 224](../preview/if-kiosk-if224.jpg)

Di lantai 3, LP 1 dan LP 2 masing-masing berisi 30 komputer. Enam baris meja menghadap TV di dinding barat. Jalur ke pintu kedua mengikuti lorong di sisi kelas. Setiap meja dilengkapi monitor, keyboard, mouse, dan PC kecil.

Di sembilan lab, 97 komputer ditempatkan di sepanjang dinding. Bagian tengah dibiarkan kosong. Jumlah dan posisi meja disesuaikan dengan denah simulasi dan foto referensi. Pengujian tata letak memeriksa jarak minimal 1,5 m dari batas meja dan kursi ke bukaan pintu yang dipetakan. MCI memiliki perabot di kedua bagian belakang, tetapi tidak termasuk pilihan ruang awal latihan.

| Ruang | Jumlah komputer |
|---|---:|
| LP 1 dan LP 2 | 30 per ruang |
| RPL, NETICS, Lab Pascasarjana | 15 per ruang |
| KBJ | 13 |
| ALPRO, GIGA, KCV, MCI | 8 per ruang |
| PKT | 7 |

[Lihat LP 1](../preview/lp-1.jpg) · [LP 2](../preview/lp-2.jpg) · [Lab RPL](../preview/lab-rpl.jpg) · [Lab GIGA](../preview/lab-giga.jpg) · [Lab KCV](../preview/lab-kcv.jpg) · [Detail komputer](../preview/lab-komputer.jpg)

Game dan pratinjau gedung memuat perabot saat dijalankan. Model GLB gedung tetap menyimpan geometri asli.

| Lantai | Tata letak dan batas gerak | Bentuk perabot |
|---|---|---|
| 1 | `src/classroom-layout.mjs` | `src/classroom-furniture.js` |
| 2 | `src/office-layout.mjs` | `src/office-furniture.js` |
| 3 | `src/lab-layout.mjs` | `src/lab-furniture.js` |

Saat model selesai dimuat, `src/doorways.js` membuka panel pintu pada jalur latihan tanpa mengubah file GLB. Kusen dan jendela di atas pintu tetap terlihat. IF 104 mempertahankan dinding dan jendela asli. Pintu kaca interaktif, perabot, plafon dan lampu ditambahkan untuk latihan. Pusat pintu berada di X 4,336 dan Z 29,82. Jelaga muncul di sekitar sumber api saat latihan.

`WorldWalk` memakai segitiga model dan permukaan tambahan di bordes serta lapangan. Pada 15 Desember 2026, setelah penambahan perabot di ketiga lantai, seluruh 108 rute dari 54 ruang awal ke dua pintu keluar berhasil dilewati di Chrome tanpa api dan dengan pintu IF 104 terbuka. Uji terpisah mencakup pintu IF 104 dalam keadaan tertutup dan terbuka, 35 pintu kubikel di lantai 2, 12 pintu ruang awal di lantai 3, serta lorong tengah dan sela antarbaris di kedua LP.

Pengujian ini terbatas pada lintasan simulasi di desktop. Di VR, stik menggerakkan rig dan gerak kepala mengikuti pelacakan headset. Gunakan batas ruang fisik headset.

Rute, label keluar, dan titik kumpul merupakan **rute latihan prototipe yang belum disahkan staf gedung**. Api/asap adalah efek visual, tanpa simulasi fisika, paparan, atau prediksi kebakaran. Model sumber IF-Kiosk masih memiliki status izin pemakaian ulang yang belum terverifikasi. Jangan menyebut hasil ini digital twin terukur atau petunjuk darurat resmi.

## Struktur untuk pengembangan tim

| Berkas | Fungsi |
|---|---|
| `index.html` | Halaman game, rig kamera, controller, UI layar dan UI dalam VR |
| `src/game.js` | Interaksi A-Frame, interior latihan, efek, alarm, Nara, checkpoint, pause/restart |
| `src/building-map.mjs`, `src/doorways.js` | Koordinat ruang, pintu, tangga dan graf rute |
| `src/world-walk.js` | Permukaan jalan dan tumbukan dengan geometri scene |
| `src/scenario-core.mjs` | Skenario, kondisi api dan progres evakuasi |
| `src/game.css` | Menu, HUD, debrief, kontrol sentuh |
| `src/scenario.test.mjs` | Pengujian logika pintu, pembatasan rute, meja dan progres |
| `model-viewer.html` | Viewer model lengkap/tiap lantai sebelumnya |

Ubah rute dan koordinat setelah walkthrough dengan staf. Pertahankan model referensi dan lapisan latihan terpisah. Hindari menghapus geometri GLB untuk membuat jalan pintas.

## Verifikasi 1 November 2026

`npm test`: pengujian meliputi pintu tertutup/terbuka, konektivitas jalur alternatif, penolakan shortcut/blokade, penghalang meja, urutan checkpoint, pause, reset state, serta bidikan dan isi APAR. Pemeriksaan sintaks JavaScript lulus.

Pengujian browser desktop: Mulai → berjalan ke pintu → E → keluar kelas → koridor barat → sisi keluar → titik kumpul berhasil mencapai checkpoint 4/4 dan dialog debrief. Kontrol jeda/lanjut, bantuan, mulai ulang, dan pemuatan versi akhir diperiksa melalui UI. Bukti visual tersedia di `preview/game-complete.png` dan `preview/game-first-person.png`.

Pengujian headset dan uji sentuh di perangkat fisik belum dilakukan. Evaluasi pengguna, skor belajar, speech input, prosedur yang disahkan, dan profiling performa tetap merupakan pekerjaan tahap berikutnya pada README.


## Eksterior kampus

Lapangan, pepohonan, meja dan area parkir berasal dari `assets/models/campus-exterior.glb` dengan sumber `blender/campus-exterior.blend`. Game menyembunyikan grup atap tambahan `Architecture` agar pelat atap dan ruang SPMB dari TC tetap terlihat.

Plaza Supeno mengikuti tinggi asli TC dengan permukaan lantai sekitar Y 0,085. Dua tangga di tepi timur plaza menghubungkannya ke lapangan pada Y −1,15. Selasar lantai satu berada di sekitar Y 0,21. Dudukan plaza, tangga ke lapangan dan penataan luar gedung merupakan penyesuaian untuk simulasi.

### Sisi IF 101

Dari pintu oranye IF 101, ikuti ubin terakota di samping kelas. Selasar menyerong keluar, lurus sebentar, lalu menyerong kembali ke arah parkiran motor. Sudut kelas tetap siku-siku. Pelat lantai 2 dan 3 mengikuti bentuk selasar tanpa tambahan ruang atau dinding. **Jalur ini belum menjadi titik keluar latihan.** Berjalan sampai ke parkiran dari sini tidak mengakhiri skenario. Dua titik keluar latihan tetap di lokasi semula.

Di sisi lapangan, jalur paving menghubungkan selasar dengan tangga musola dan panggung. Tangga utama keduanya menghadap lapangan. Panggung juga memiliki tangga samping di arah musola. Denah dan foto menjadi acuan penempatan serta bentuk, dengan ukuran yang disesuaikan dengan model TC.

[Denah selasar](../preview/denah-selasar-if101.jpg) · [Pintu IF 101](../preview/akses-if101.jpg) · [Selasar](../preview/selasar-if101.jpg) · [Ujung selasar di parkiran motor](../preview/parkiran-if101.jpg) · [Pelat lantai 2 dan 3](../preview/pelat-selasar-if101.jpg)

[Tampak atas halaman](../preview/denah-halaman-if101.jpg) · [Tampak halaman](../preview/halaman-if101.jpg) · [Musola](../preview/musola.jpg) · [Panggung](../preview/panggung.jpg)

`src/east-courtyard.js` menggabungkan `src/mushola.js`, `src/courtyard-stage.js`, dan `src/parking-passage.js`. Halaman tampil di game serta di pratinjau gedung lengkap dan lantai 1. Pelat selasar juga tampil di pratinjau masing-masing lantai atas. Area parkir beserta kendaraannya dimuat di game. `src/doorways.js` membuat bukaan selasar dan memasang pintu oranye saat model dimuat. File GLB asli tetap utuh.

### Efek kebakaran

APAR menyemprotkan partikel serbuk dari nosel. Api misi koridor, titik api lain di gedung, dan setiap pohon mempunyai tingkat kebakaran tersendiri. Semburan terarah mengurangi nyala dan asap titik yang terkena. Setelah api misi padam, pemain dapat terus menggunakan sisa APAR untuk titik lain sebelum mencapai titik kumpul. Mulai ulang mengembalikan seluruh sumber api.
