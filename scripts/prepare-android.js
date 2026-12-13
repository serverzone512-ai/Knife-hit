// Run after `npx cap add android`, before `npx cap sync android`.
//  - launcher icon (legacy PNGs; adaptive icon removed so the full art shows)
//  - portrait lock, no cloud backup, no cleartext traffic
//  - versionCode / versionName from env (VERSION_CODE, VERSION_NAME)
//  - release build: R8 shrink + resource shrink, and signing from env when KEYSTORE_PATH is set
const fs = require('fs'), path = require('path');
const res = 'android/app/src/main/res';
const sizes = { 'mipmap-mdpi': 48, 'mipmap-hdpi': 72, 'mipmap-xhdpi': 96, 'mipmap-xxhdpi': 144, 'mipmap-xxxhdpi': 192 };
for (const [dir, px] of Object.entries(sizes)) {
  const d = path.join(res, dir);
  fs.mkdirSync(d, { recursive: true });
  for (const n of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'])
    fs.copyFileSync(`resources/icons/icon-${px}.png`, path.join(d, n));
}
fs.rmSync(path.join(res, 'mipmap-anydpi-v26'), { recursive: true, force: true });

/* ---- manifest ---- */
const mf = 'android/app/src/main/AndroidManifest.xml';
let x = fs.readFileSync(mf, 'utf8');
if (!x.includes('screenOrientation')) x = x.replace(/<activity(\s)/, '<activity android:screenOrientation="portrait"$1');
x = x.replace(/android:allowBackup="true"/, 'android:allowBackup="false"');
if (!x.includes('usesCleartextTraffic')) x = x.replace(/<application(\s)/, '<application android:usesCleartextTraffic="false"$1');
if (!x.includes('android:allowBackup="false"') || !x.includes('usesCleartextTraffic="false"') || !x.includes('screenOrientation="portrait"')) { console.error('manifest patch failed'); process.exit(1); }
fs.writeFileSync(mf, x);

/* ---- gradle ---- */
const gf = 'android/app/build.gradle';
let g = fs.readFileSync(gf, 'utf8');
const must = (re, what) => { if (!re.test(g)) { console.error('build.gradle pattern not found: ' + what); process.exit(1); } };
const vc = process.env.VERSION_CODE || '1', vn = process.env.VERSION_NAME || '1.0.0';
must(/versionCode\s*=?\s*\d+/, 'versionCode'); must(/versionName\s*=?\s*"[^"]*"/, 'versionName');
g = g.replace(/versionCode(\s*=?\s*)\d+/, `versionCode$1${vc}`).replace(/versionName(\s*=?\s*)"[^"]*"/, `versionName$1"${vn}"`);
must(/minifyEnabled\s*=?\s*false/, 'minifyEnabled');
g = g.replace(/minifyEnabled(\s*=?\s*)false/, 'minifyEnabled$1true\n            shrinkResources true');
if (process.env.KEYSTORE_PATH) {
  must(/buildTypes\s*\{\s*release\s*\{/, 'buildTypes.release');
  g = g.replace(/(buildTypes\s*\{\s*release\s*\{\s*)/, '$1signingConfig = signingConfigs.release\n            ');
  g = g.replace(/buildTypes\s*\{/, `signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_PATH"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {`);
}
fs.writeFileSync(gf, g);
console.log(`Android project prepared: icons, portrait, hardened manifest, version ${vn} (${vc}), release shrink${process.env.KEYSTORE_PATH ? ', signed' : ''}`);
