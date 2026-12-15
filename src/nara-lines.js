export const APAR_HINTS={
  pickup:'Ambil APAR terdekat dengan Q atau laser di VR. Kita perlu memadamkan api yang menutup jalan.',
  refill:'Isi APAR habis. Kembali ke dudukan APAR untuk mengambil tabung baru dengan tombol Q.',
  clear:'Api menutup jalan. Bidik dasar api dari jarak aman, lalu tahan Spasi sampai padam.'
};

const routeDialogue=[
  ['ambil-apar',[
    APAR_HINTS.pickup,
    'Cari tabung APAR di dinding koridor. Dekati dudukannya lalu tekan Q sebelum melanjutkan.',
    'Siapkan APAR dulu. Ambil tabung dengan Q, lalu ikuti saya menuju jalur yang tertutup api.'
  ]],
  ['isi-apar',[
    APAR_HINTS.refill,
    'Tabungnya sudah kosong. Ambil APAR baru dengan Q sebelum kembali ke jalur yang terbakar.',
    'Kita butuh APAR berisi untuk melanjutkan. Cari dudukan APAR di koridor lalu tekan Q.'
  ]],
  ['padamkan-jalur',[
    APAR_HINTS.clear,
    'Gunakan APAR untuk membuka jalur ini. Arahkan ke dasar api, lalu tahan Spasi atau trigger kanan di VR.',
    'Kita lanjut setelah api padam. Dari jarak aman, arahkan APAR ke bagian dasar api dan semprot.'
  ]],
  ...['motor','mobil'].flatMap(exit=>{
    const label=exit==='motor'?'Parkiran Motor':'Parkiran Mobil';
    return [
      ['parkiran-'+exit,[
        `Ikuti saya menuju ${label}. Jaga jarak dari api.`,
        `Tujuan kita ${label}. Tetap di jalur ini dan ikuti saya.`,
        `Ayo, lanjut ke ${label}. Perhatikan arah yang saya tunjukkan.`,
        `Saya akan memandu dari depan. Ikuti saya sampai ke ${label}.`,
        `Perhatikan jalur di depan kita. Saya akan menuntun kamu ke ${label}.`
      ]],
      ...['utara','selatan'].map(stair=>[stair+'-'+exit,[
        `Ikuti saya lewat tangga ${stair} menuju ${label}. Jaga jarak dari api.`,
        `Kita turun lewat tangga ${stair}. Setelah itu, lanjut ke ${label}.`,
        `Tujuan kita ${label}. Tetap bersama saya saat turun lewat tangga ${stair}.`,
        `Ikuti saya ke tangga ${stair}. Sesampainya di bawah, kita menuju ${label}.`,
        `Ayo, kita turun melalui tangga ${stair}. Pintu keluarnya menuju ${label}.`
      ]])
    ];
  }),
  ['jauhi-api',[
    'Jauhi api dan kembali ke koridor yang masih bisa dilalui.',
    'Kita perlu menjauh dari api. Kembali lewat koridor yang masih terbuka.',
    'Berbaliklah jika ada api di depan. Cari koridor yang masih bisa dilewati.',
    'Mundur perlahan dari area ini. Cari jalan lewat koridor yang tidak terkena api.',
    'Jangan lanjut ke arah api. Kembali ke jalur yang masih terbuka.'
  ]]
];

const repliesByHint=new Map(routeDialogue.map(([,lines])=>[lines[0],lines]));
const detourDialogue=[
  ['putar-motor','Jalan terdekat terbakar. Ikuti saya memutar menuju Parkiran Motor.'],
  ['putar-mobil','Jalan terdekat terbakar. Ikuti saya memutar menuju Parkiran Mobil.']
];

export function nextNaraReply(hint,previous,detourExit){
  const replies=repliesByHint.get(hint);
  if(!replies)return hint;
  const detour=detourDialogue.find(([file])=>file==='putar-'+detourExit);
  const choices=detour?[detour[1],...replies]:replies;
  return choices[(choices.indexOf(previous)+1)%choices.length];
}

export const narration = {
  ...Object.fromEntries(detourDialogue.map(([file,line])=>[line,`nara-${file}.mp3`])),
  ...Object.fromEntries(routeDialogue.flatMap(([file,lines])=>lines.map((line,index)=>[
    line,`nara-${file}${index?`-${index+1}`:''}.mp3`
  ]))),
  "APAR sudah di tangan. Dekati api dari jalur aman, arahkan ke dasar api, lalu tahan Spasi atau tombol Semprot.": "nara-6cd4f7cc.mp3",
  "Ada bagian plafon yang runtuh. Ikuti koridor menuju tangga barat.": "nara-9cd20d65.mp3",
  "Alarm latihan berbunyi. Buka pintu kelas, tinggalkan barang, dan perhatikan jalur yang tersedia.": "nara-901cd901.mp3",
  "Api latihan padam. Jalur di depan tetap ditutup; lanjutkan evakuasi melalui koridor barat.": "nara-7ab7dde2.mp3",
  "Api sudah padam, tetapi jalur ini tetap ditutup. Gunakan koridor barat.": "nara-01c6bb9c.mp3",
  "Arahkan bidik ke dasar api, lalu tahan Spasi, tombol Semprot, atau trigger kanan di VR. Jalur di depan tetap ditutup.": "nara-f52bdae3.mp3",
  "Dekati APAR di dinding kelas untuk mengambilnya.": "nara-868546d7.mp3",
  "Dekati pintu bertanda KELUAR untuk membukanya.": "nara-99c0a5ef.mp3",
  "Dekati pintu bertanda KELUAR, lalu tekan E atau pilih pintu dengan laser. Tinggalkan barang di kelas.": "nara-a057a7da.mp3",
  "Ikuti koridor barat hingga ujung, lalu perhatikan tanda keluar menuju sisi seberang.": "nara-5e176e29.mp3",
  "Ikuti koridor ke barat. Di simpang belok kanan, lalu masuk tangga di kiri untuk turun.": "nara-a891e31d.mp3",
  "Isi APAR habis. Lanjutkan melalui jalur alternatif atau mulai ulang latihan.": "nara-9230fae0.mp3",
  "Jalur di sebelah timur tertutup dalam skenario ini. Amati koridor ke arah barat untuk menemukan alternatif.": "nara-d448a7f8.mp3",
  "Jalur ini ditutup dalam skenario. Jangan melewati penghalang; amati koridor ke arah sebaliknya.": "nara-1e5347dd.mp3",
  "Kamu meninggalkan kelas dan mencapai titik kumpul melalui koridor alternatif.": "nara-0d7988d9.mp3",
  "Kamu sudah mencapai keluar latihan. Lanjutkan ke lingkaran titik kumpul yang berwarna hijau.": "nara-1884e94d.mp3",
  "Kamu sudah tiba di titik kumpul latihan. Tetap ikuti instruksi petugas dalam situasi nyata.": "nara-938a33c9.mp3",
  "Kamu turun dari lantai 3 melalui lantai 2, lalu mencapai titik kumpul dari lantai 1.": "nara-08a997d8.mp3",
  "Lantai 2. Lanjutkan lewat putaran tangga berikutnya menuju lantai 1.": "nara-e7ec074b.mp3",
  "Mode VR belum tersedia. Gunakan browser headset melalui HTTPS, atau lanjutkan di layar.": "nara-5fd03f8b.mp3",
  "Mulai di kelas IF 104. Buka pintu kelas dan ikuti koridor alternatif menuju titik kumpul.": "nara-198df0bc.mp3",
  "Mulai di koridor lantai 3. Ikuti tangga barat melalui lantai 2, lalu lanjutkan ke titik kumpul dari lantai 1.": "nara-c02fc7cf.mp3",
  "Pintu terbuka. Perhatikan area yang ditutup, lalu tentukan jalur alternatif.": "nara-27dc1d53.mp3",
  "Saya Nara, karakter virtual untuk latihan ini, bukan petugas darurat. Tekan Mulai saat kamu siap.": "nara-a077030a.mp3",
  "Saya Nara, karakter virtual untuk latihan ini. Tekan Mulai untuk memulai sesi baru.": "nara-bff97b91.mp3",
  "Saya Nara, pemandu virtual untuk latihan ini. Tekan Mulai untuk berlatih.": "nara-ae4c7888.mp3",
  "Turun lewat tangga barat. Ikuti bordes dan putaran tangga sampai lantai satu.": "nara-10048a7a.mp3",
  "WebXR tidak tersedia di browser ini. Kamu tetap bisa bermain dengan keyboard atau layar sentuh.": "nara-99f03c9b.mp3",
  "Ambil APAR di dinding kanan kelas IF 104.": "nara-ae7d1408.mp3",
  "APAR habis. Kembali ke tempat APAR di kelas untuk mengisi ulang.": "nara-936d36bf.mp3",
  "Api padam. Lanjutkan ke titik kumpul.": "nara-a09f19e0.mp3",
  "Padamkan api di koridor timur. Arahkan semprotan ke dasar api.": "nara-bc0f3c98.mp3"
};
