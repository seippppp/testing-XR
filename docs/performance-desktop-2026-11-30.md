# Pengukuran performa NARA Rescue di Chrome desktop

Tanggal: 30 November 2026. Simulasi dibuka dari `http://localhost:8080/` pada Chrome PC, lalu dijalankan dengan tombol **Main di layar**. Setiap sampel diambil selama sekitar 12 detik pada adegan yang sedang aktif. FPS dan persentil waktu frame dihitung dari jarak antarpemanggilan `requestAnimationFrame`. Draw calls, triangles, geometries, dan textures dibaca dari `a-scene.renderer.info`. Metrik memori dan waktu skrip dibaca dari Chrome DevTools Protocol `Performance.getMetrics`.

| Adegan | FPS rata-rata | Frame p50 | Frame p95 | Frame p99 | Draw calls | Triangles | Geometries | Textures |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Koridor lantai 3, api terlihat | 31,08 | 34,6 ms | 35,1 ms | 35,6 ms | 201 | 128.043 | 614 | 27 |
| Ruang IF 104 lantai 1 | 30,77 | 34,7 ms | 35,0 ms | 41,7 ms | 688 | 336.105 | 580 | 27 |

Pada sampel IF 104, 242 dari 370 interval frame melewati 33,3 ms. Waktu eksekusi skrip bertambah 7,37 detik dan waktu tugas main thread bertambah 7,90 detik selama sampel 12,04 detik. Memori JavaScript yang sedang digunakan pada akhir sampel adalah 102,4 MB (97,7 MiB). Angka `geometries` dan `textures` merupakan jumlah resource, bukan penggunaan VRAM dalam MB.

IF 104 menghasilkan sekitar 3,4 kali draw call dan 2,6 kali segitiga dibanding koridor lantai 3. Pengukuran ini menguji dua titik awal statis di Chrome desktop. Hasilnya belum mencakup gerakan sepanjang rute, penyemprotan APAR, keruntuhan, atau mode WebXR di Quest. Untuk nilai performa VR yang dapat dipakai sebagai hasil akhir proyek, ulangi pengukuran pada Quest dengan OVR Metrics Tool dan catat FPS, waktu CPU/GPU per frame, serta dropped frames selama simulasi berlangsung.

Screenshot: [koridor lantai 3](performance-desktop-lantai3.jpg) dan [ruang IF 104](performance-desktop-if104.jpg).
