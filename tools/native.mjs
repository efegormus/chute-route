// Creates the Android or iOS project from scratch: `npm run android` / `npm run ios`.
// The native folders are generated, never edited by hand, so every setting that matters lives here and in capacitor.config.json.
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const platform = process.argv[2], run = c => execSync(c, { stdio: 'inherit' }), pkg = JSON.parse(fs.readFileSync('package.json')), cfg = JSON.parse(fs.readFileSync('capacitor.config.json'));
if (!['android', 'ios'].includes(platform)) throw Error('Use: node tools/native.mjs android|ios');
if (cfg.appId.startsWith('com.example.')) console.warn('\n⚠  appId is still com.example.*. Change it in capacitor.config.json before you upload to a store. It can never change after that.\n');
const build = process.env.BUILD_NUMBER || '1', edit = (file, ...pairs) => { let s = fs.readFileSync(file, 'utf8'); for (const [a, b] of pairs) { const n = s.replace(a, b); if (n === s && !(a instanceof RegExp ? new RegExp(a.source).test(s) : s.includes(a))) throw Error('Could not patch ' + file + ': ' + a); s = n; } fs.writeFileSync(file, s); };
fs.rmSync(platform, { recursive: true, force: true }); run('npx cap add ' + platform);
run(`npx capacitor-assets generate --${platform} --assetPath resources --iconBackgroundColor "#58bce8" --iconBackgroundColorDark "#16294d" --splashBackgroundColor "#58bce8" --splashBackgroundColorDark "#58bce8"`);
if (platform === 'android') {
  edit('android/app/src/main/AndroidManifest.xml', ['<activity', '<activity\n            android:screenOrientation="portrait"']);
  edit('android/app/build.gradle', [/versionCode \d+/, 'versionCode ' + build], [/versionName ".*?"/, `versionName "${pkg.version}"`],
    // Signing data comes from the environment, so no key or password is ever stored in the repository
    [/ {4}buildTypes \{\s+release \{/, `    signingConfigs {
        release {
            if (System.getenv("KEYSTORE_FILE")) {
                storeFile file(System.getenv("KEYSTORE_FILE"))
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            if (System.getenv("KEYSTORE_FILE")) signingConfig signingConfigs.release`]);
} else {
  const plist = 'ios/App/App/Info.plist', proj = 'ios/App/App.xcodeproj/project.pbxproj';
  edit(plist, [/<key>UISupportedInterfaceOrientations<\/key>\s*<array>[\s\S]*?<\/array>/, '<key>UISupportedInterfaceOrientations</key>\n\t<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>\n\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>']);
  edit(proj, [/MARKETING_VERSION = .*?;/g, `MARKETING_VERSION = ${pkg.version};`], [/CURRENT_PROJECT_VERSION = .*?;/g, `CURRENT_PROJECT_VERSION = ${build};`], [/TARGETED_DEVICE_FAMILY = .*?;/g, 'TARGETED_DEVICE_FAMILY = 1;'],
    // Apple asks for a privacy manifest because the save is mirrored to UserDefaults. It is added next to the asset catalog.
    [/^(.*)504EC30F1FED79650016851F(.*)Assets\.xcassets in Resources \*\/ = .*$/m, m => m + '\n\t\tC0FFEE000000000000000001 /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = C0FFEE000000000000000002 /* PrivacyInfo.xcprivacy */; };'],
    [/^.*504EC30E1FED79650016851F \/\* Assets\.xcassets \*\/ = .*$/m, m => m + '\n\t\tC0FFEE000000000000000002 /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };'],
    [/^\s*504EC30E1FED79650016851F \/\* Assets\.xcassets \*\/,$/m, m => m + '\n\t\t\t\tC0FFEE000000000000000002 /* PrivacyInfo.xcprivacy */,'],
    [/^\s*504EC30F1FED79650016851F \/\* Assets\.xcassets in Resources \*\/,$/m, m => m + '\n\t\t\t\tC0FFEE000000000000000001 /* PrivacyInfo.xcprivacy in Resources */,']);
  fs.writeFileSync('ios/App/App/PrivacyInfo.xcprivacy', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
	<key>NSPrivacyTracking</key><false/>
	<key>NSPrivacyTrackingDomains</key><array/>
	<key>NSPrivacyCollectedDataTypes</key><array/>
	<key>NSPrivacyAccessedAPITypes</key><array><dict>
		<key>NSPrivacyAccessedAPIType</key><string>NSPrivacyAccessedAPICategoryUserDefaults</string>
		<key>NSPrivacyAccessedAPITypeReasons</key><array><string>CA92.1</string></array>
	</dict></array>
</dict></plist>
`);
}
console.log(`\n${platform} is ready. Open it with: npx cap open ${platform}\n`);
