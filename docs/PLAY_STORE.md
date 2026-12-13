# Knife Hit: Google Play তে প্রকাশের গাইড

## ১. কী কী তৈরি আছে
- `Play Store release (signed AAB)` workflow: Play Console-এ আপলোড করার `.aab` ফাইল বানায় (Android 16 / API 36, R8 shrink, সাইন করা)।
- ডেমো স্টোর রিলিজে **বন্ধ** থাকে (`DEMO_STORE=false`): ফ্রি কয়েন বা ফ্রি Remove Ads আর হয় না।
- `docs/privacy-policy.html`, `docs/store/listing.md` (বর্ণনা, কনটেন্ট রেটিং, Data safety), স্ক্রিনশট workflow।

## ২. আপলোড কী (keystore) বানান ও secrets দিন (একবারই)
নিজের কম্পিউটারে (Java আছে এমন) এই কমান্ড চালান। ফাইল আর পাসওয়ার্ড **কাউকে দেবেন না, রিপোতে রাখবেন না**, ব্যাকআপ রাখুন:
```
keytool -genkeypair -v -keystore knifehit-upload.keystore -alias knifehit -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 knifehit-upload.keystore      # Mac: base64 -i knifehit-upload.keystore
```
GitHub রিপো > Settings > Secrets and variables > Actions > New repository secret, চারটা দিন:
`KEYSTORE_BASE64` (উপরের base64 আউটপুট), `KEYSTORE_PASSWORD`, `KEY_ALIAS` (knifehit), `KEY_PASSWORD`।
তারপর Actions > "Play Store release (signed AAB)" > Run workflow (version name দিন, যেমন 1.0.0)। শেষে artifact `KnifeHit-play-release` থেকে `.aab` নামান।
Play Console-এ "Play App Signing" চালু রাখুন (ডিফল্ট), তাহলে আপলোড কী হারালে রিসেট করা যায়।
(পরীক্ষা করতে চাইলে Run workflow-এ `dry_run` টিক দিন, এতে আসল কী লাগে না।)

## ৩. Privacy Policy লিংক
1. `docs/privacy-policy.html`-এ `YOUR-EMAIL@example.com` বদলে আপনার আসল ইমেইল দিন।
2. GitHub রিপো > Settings > Pages > Source: "Deploy from a branch", Branch: `main`, Folder: `/docs`।
3. লিংক হবে: `https://serverzone512-ai.github.io/Knife-hit/privacy-policy.html` (এটাই Play Console-এ দিন)।

## ৪. Store listing
`docs/store/listing.md` থেকে নাম, বর্ণনা, ক্যাটাগরি, কনটেন্ট রেটিং ও Data safety-র উত্তর কপি করুন।
ছবি: Actions > "Store assets" workflow চালালে `docs/store/` ফোল্ডারে ৫টা স্ক্রিনশট (1080x1920), feature graphic (1024x500) আর 512px আইকন কমিট হয়ে যাবে।

## ৫. In-app purchase ও অ্যাড (এখনো বাকি, আপনি আলাদা জায়গায় টেস্ট করছেন)
গেমে এখন শুধু ডেমো ফ্লো আছে। আসল সংযোগের জায়গা তৈরি:
- কয়েন কিনলে `grantCoins(n)`, Remove Ads কিনলে `grantAdFree()` ডাকতে হবে (`www/index.html`)।
- Play Console > Monetize > In-app products: প্রতিটা প্যাকের জন্য একটা managed product (প্রস্তাবিত id: `coins_500`, `coins_1000` ...) আর `remove_ads`। দেশভেদে দাম (USD, GBP, HKD) এখানেই ঠিক হয়।
- নেটিভ বিলিং প্লাগইন যোগ করে ক্রয় সফল হলে উপরের দুই ফাংশন ডাকুন। ক্রয় ভেরিফাই সার্ভারে করলে সবচেয়ে নিরাপদ।
- AdMob: banner/rewarded প্লাগইন যোগ করলে CSP (`www/index.html`-এর meta) আর `AndroidManifest`-এ AdMob app id লাগবে; Data safety ফর্মে বিজ্ঞাপন ID "Yes" দিন।
- রিলিজ বিল্ডে `DEMO_STORE=false` থাকায় এই সংযোগ না দিলে "Purchases are not available yet" দেখাবে। এটা ইচ্ছাকৃত।

## ৬. প্রকাশের আগে চেকলিস্ট
- [ ] Play Developer account (এককালীন ফি) ও identity verification
- [ ] Privacy policy লিংক বসানো, ইমেইল ঠিক করা
- [ ] Data safety ফর্ম ও Content rating (IARC) পূরণ
- [ ] App access: লগইন নেই, তাই "all functionality available without special access"
- [ ] Ads declaration (AdMob দিলে "Yes"), Target audience: ১৩+ বা ১৮+ (শিশুদের জন্য নয়)
- [ ] ফোনে `.aab` থেকে বানানো বিল্ড (internal testing track) দিয়ে সব স্ক্রিন একবার দেখা
- [ ] নতুন ব্যক্তিগত ডেভেলপার অ্যাকাউন্টে প্রোডাকশনের আগে closed testing (টেস্টার সংখ্যা ও দিন) লাগতে পারে, Play Console-এর বর্তমান নিয়ম দেখুন
- [ ] প্রতিটা নতুন আপলোডে versionCode নিজে থেকে বাড়ে (workflow run number)
