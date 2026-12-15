# NARA Rescue — paket aset gedung IF

Pembaruan 1 November 2026: halaman utama kini merupakan prototipe latihan first person. Untuk viewer model yang dijelaskan di bawah, buka `http://localhost:8080/model-viewer.html`. Lihat [panduan game](GAME-GUIDE.md) untuk status fitur terbaru; batas kesiapan di bawah menggambarkan paket aset referensi, bukan seluruh fitur prototipe game.

## Gedung di scene latihan

Scene dan pilihan **Gedung lengkap** di `model-viewer.html` memuat `assets/models/if-building.glb`. Pada 14 Desember 2026, kedua file sumber gedung utuh di folder lokal `assets/source/if-kiosk/` cocok byte demi byte dengan [model XThinct/IF-Kiosk pada commit 8b3f061](https://github.com/XThinct/IF-Kiosk/tree/8b3f06126f90fdf03bde9d048971b365a72bcfdc/frontend/public/models).

| Sumber | ID blob Git |
|---|---|
| `TC.obj` | `e3aac795bffcce1ddf65e1c795684903c3a2060e` |
| `TC.mtl` | `7138a853d50a84e3c469ee3562a43acfd402fcb5` |

File OBJ terpisah untuk lantai 1–3 berbeda antarversi, termasuk pengelompokan IF 110 dan akses SPMB. Viewer tetap menyediakan ekspor per lantai dari paket awal. Riwayat konversi di `commit.txt` dan manifest merujuk ke sumber awal tersebut. Saat meninjau bentuk gedung untuk latihan, gunakan **Gedung lengkap**. Lihat [panduan game](GAME-GUIDE.md) untuk penyesuaian interaksi.

## Hasil yang disiapkan

- `blender/nara-if-building.blend`: sumber Blender yang dapat diedit. Collection `TC` menampilkan gedung lengkap; `Lantai 1` sampai `Lantai 4` menyimpan model lantai terpisah. Aktifkan collection lantai melalui Outliner bila diperlukan. Jangan tampilkan TC dan lantai sekaligus karena permukaannya bertumpuk.
- `assets/models/if-building.glb`: gedung lengkap untuk overview.
- `assets/models/floor-1.glb` hingga `floor-4.glb`: lantai mandiri untuk pengembangan area latihan.
- `assets/models/manifest.json`: dimensi, jumlah objek/segitiga, hash sumber, dan ukuran file.
- `assets/source/if-kiosk/`: OBJ/MTL asli beserta commit sumber.
- `preview/`: render Blender. Tampilan render memakai pencahayaan studio; pencahayaan web dapat berbeda.

## NARA dan APAR di map latihan

- Buka `blender/nara-if-building-with-props.blend` untuk melihat gedung lengkap dengan NARA dan APAR. Collection keduanya dapat dipindah atau disembunyikan secara terpisah. File konversi asli `nara-if-building.blend` tetap menjadi sumber gedung tanpa prop.
- `assets/models/nara.glb` memakai robot lengkap dari versi terbaru `NARA_detailed.glb`, tinggi 0,70 m. Dalam scene latihan, bagian bawah robot berada pada lantai di Y 0,212 m di dekat pintu IF 104 (X=5,25; Z=30,8).
- `assets/models/apar.glb` berasal dari `APAR_3D.obj`, tinggi 0,55 m, bagian bawah pada 0,75 m di sisi dinding kelas (X=9,55; Z=31,5). Sumber OBJ tidak menyertakan MTL yang dirujuk; warna material dipulihkan dari nama bagiannya.
- Keduanya dimuat pada halaman latihan dan pratinjau gedung/lantai 1. Skala ini mengikuti satuan model gedung yang diperlakukan sebagai meter; ukuran fisik dan posisi pemasangan sebenarnya belum diukur.

Untuk membuat ulang GLB dan file Blender gabungan:

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --python tools/place_nara_apar.py
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --python tools/verify_nara_apar.py
```

Paket ini mengonversi aset asli IF-Kiosk lewat Blender, bukan menggambar ulang gedung berdasarkan perkiraan. Bentuk dan triangulasi mengikuti OBJLoader pada sumber. Warna MTL dikonversi dari sRGB ke linear; transparansi dipertahankan. Material Phong sumber diterjemahkan ke PBR GLB, sehingga kilap/transparansi/pencahayaan tidak dijamin identik piksel demi piksel. Tidak ada decimation agar bentuk sumber tetap terjaga.

## Menjalankan pratinjau

```sh
npm install
npm start
```

Buka http://localhost:8080/model-viewer.html. Geser model untuk memutar, gunakan scroll atau cubit untuk zoom, pilih lantai, atau atur ulang sudut pandang. Dependensi A-Frame 1.7.1 disimpan lokal sehingga pratinjau tidak memerlukan CDN saat berjalan. Mode VR memperlihatkan model meja, bukan navigasi evakuasi di dalam gedung. Tombol VR tidak membuktikan kompatibilitas perangkat.

Untuk headset, layani folder proyek melalui HTTPS yang dapat diakses headset. Server `npm start` hanya untuk pengembangan lokal di komputer. Dukungan headset, controller, kenyamanan, serta target 72 Hz masih harus diuji langsung sesuai README.

## Integrasi A-Frame / JavaScript

GLB dapat dimuat langsung dengan komponen resmi `gltf-model`:

```html
<a-scene>
  <a-assets>
    <a-asset-item id="if-floor" src="assets/models/floor-1.glb"></a-asset-item>
  </a-assets>
  <a-entity id="building" gltf-model="#if-floor"></a-entity>
</a-scene>
```

Contoh mencari mesh ruang untuk memasang pemicu skenario:

```js
const entity = document.querySelector('#building');
entity.addEventListener('model-loaded', () => {
  const rooms = new Map();
  entity.getObject3D('mesh').traverse(object => {
    if (!object.isMesh) return;
    const name = object.userData.source_object || object.parent?.userData.source_object || object.name;
    if (!rooms.has(name)) rooms.set(name, []);
    rooms.get(name).push(object);
  });
  // Gunakan nama dalam manifest. Satu ruang dapat memiliki beberapa primitive material.
  console.log(rooms);
});
```

File yang sama dapat dimuat melalui `GLTFLoader.load()` di Three.js. A-Frame sudah menyediakan Three.js melalui `AFRAME.THREE`; jangan memasukkan salinan Three.js lain ke scene A-Frame tanpa kebutuhan khusus.

Setiap aset dipusatkan di X/Z dan alasnya diletakkan pada Y=0, sama dengan `finalizeModel` IF-Kiosk. Dengan demikian, **file lantai terpisah tidak boleh langsung ditumpuk di posisi 0 untuk membentuk gedung**. Gunakan model lengkap untuk susunan utuh. Transformasi pusat per aset tersedia dalam manifest jika ingin membangun susunan sendiri.

Satu unit sumber diperlakukan sebagai satu meter. Dimensi ini belum diukur di lapangan. Jangan mengubah skala menjadi model meja untuk scene latihan ukuran manusia. Tentukan posisi awal, tinggi lantai, arah pintu, serta clearance dari pengukuran/inspeksi, bukan dari titik tengah bounding box.

## Batas kesiapan untuk NARA Rescue

Ini fondasi aset dan contoh integrasi, belum aplikasi final latihan kebakaran. Model sumber adalah model kiosk/overview: detail interior, kelengkapan pintu, dan ruang bebas perlu ditinjau untuk navigasi orang pertama. Belum disiapkan navmesh, collider, route graph, teleportasi, checkpoint, api/asap, alarm, karakter Nara, pause/caption dalam VR, maupun debrief. Jangan memakai bounding box seluruh ruang sebagai collider karena dapat menutup pintu dan koridor.

Untuk scope README, mulai dari satu lantai/area terhubung. Tentukan rute alternatif dan assembly point setelah pemeriksaan staf. Simpan collider sederhana, titik navigasi, dan efek sebagai lapisan terpisah agar model referensi tetap dapat dibandingkan. Kinerja Quest belum diukur; model lengkap memiliki banyak primitive material. Muat hanya satu area latihan, profil draw calls, lalu buat varian optimasi terpisah bila perlu.

## Membangun ulang dan memeriksa

Dari direktori proyek (PowerShell):

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --python tools/build_blender_assets.py
npm run validate
```

Tambahkan `-- --no-render` pada perintah Blender bila hanya memerlukan ekspor. Proses akan menimpa file `.blend`/GLB hasil generasi; simpan suntingan manual ke nama lain terlebih dahulu. Skrip membaca OBJ/MTL lokal dan tidak mengeksekusi kode repositori sumber.

Validator Khronos memeriksa struktur setiap GLB, membandingkan jumlah segitiga ekspor dengan triangulasi sumber, dan membandingkan posisi seluruh corner segitiga pada ketelitian 0,0001 unit sumber sebelum transformasi pemusatan. Kelima GLB lolos tanpa error/warning; hitungan dan posisi corner cocok. Laporan ada di `docs/asset-validation.json`. Pemeriksaan ini bukan bukti ketepatan ukuran dunia nyata atau kelayakan rute. Blender 5.2.2 LTS dipakai pada pembuatan awal.

## Sumber dan izin

Sumber tampilan: https://hadziq.github.io/IF-Kiosk/

Repositori sumber: https://github.com/hadziq/IF-Kiosk — file `frontend/public/models/*.obj` dan `*.mtl`, pada commit yang tercantum di `assets/source/if-kiosk/commit.txt` dan manifest. Diakses 1 November 2026. Aset aslinya bukan karya tim NARA; hasil ini merupakan konversi dengan bantuan AI melalui skrip Blender.

Saat pemeriksaan, repositori sumber tidak mencantumkan file LICENSE yang memberikan izin pemakaian ulang model. Status izin model **belum terverifikasi**. Konfirmasikan kepada pemilik aset/dosen sebelum redistribusi atau publikasi final; catat izin tersebut pada asset log README. Jangan mengklaim model ini sebagai karya orisinal tim. Tidak ada kontak kepada pemilik aset atau publikasi yang dilakukan dalam pekerjaan ini.

A-Frame 1.7.1: MIT, lihat `assets/vendor/AFRAME-LICENSE`. gltf-validator: Apache-2.0, versi dikunci pada package-lock. Panduan GLB resmi: https://aframe.io/docs/1.7.0/components/gltf-model.html
