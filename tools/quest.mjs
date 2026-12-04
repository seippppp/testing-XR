import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';

const candidates = [
  join(process.env.ANDROID_HOME || '.', 'platform-tools', 'adb.exe'),
  join(process.env.LOCALAPPDATA || '.', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
  join(tmpdir(), 'nara-adb', 'platform-tools', 'adb.exe')
];
const adb = process.env.ADB || candidates.find(path => existsSync(path)) || 'adb';
try {
  const devices = execFileSync(adb, ['devices'], {encoding:'utf8'});
  const ready = devices.split(/\r?\n/).filter(line => /\sdevice$/.test(line.trim()));
  if (ready.length !== 1) throw new Error('Sambungkan satu Quest melalui USB, aktifkan Developer Mode, lalu izinkan USB debugging di headset.');
  const page = await fetch('http://127.0.0.1:8080/');
  if (!page.ok || !(await page.text()).includes('NARA Rescue')) throw new Error('Jalankan npm start di folder NARA Rescue terlebih dahulu.');
  const target=['-s',ready[0].split(/\s+/)[0]];
  execFileSync(adb, [...target,'reverse','tcp:8080','tcp:8080']);
  execFileSync(adb, [...target,'shell','am','start','-a','android.intent.action.VIEW','-d','http://localhost:8080/','com.oculus.browser'], {stdio:'inherit'});
} catch (error) {
  console.error(error.code === 'ENOENT' ? 'Pasang Android SDK Platform Tools atau set ADB ke lokasi adb.exe.' :
    error.message === 'fetch failed' ? 'Jalankan npm start terlebih dahulu.' : error.message);
  process.exitCode = 1;
}
