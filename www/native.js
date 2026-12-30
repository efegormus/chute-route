/* Bridges the web game to the phone when it runs inside the Capacitor app. In a browser it only adds offline support. */
(function () {
'use strict';
const C = window.Capacitor, native = !!(C && C.isNativePlatform && C.isNativePlatform()), P = (C && C.Plugins) || {}, KEY = 'chute-route-1';
const quiet = p => { if (p && p.catch) p.catch(() => {}); };
window.Native = {
  on: native,
  /* The system may clear web storage, so the app keeps a second copy of the save in native preferences */
  save(json) { if (native && P.Preferences) quiet(P.Preferences.set({ key: KEY, value: json })); }
};
if (native) {
  document.documentElement.classList.add('native');
  let have = null; try { have = localStorage.getItem(KEY); } catch (e) {}
  if (!have && P.Preferences) P.Preferences.get({ key: KEY }).then(r => { if (r && r.value) { try { localStorage.setItem(KEY, r.value); location.reload(); } catch (e) {} } }).catch(() => {});
  if (P.App) quiet(P.App.addListener('backButton', () => { if (!window.__game || !window.__game.back()) P.App.exitApp(); }));
} else if (window.top === window && /^https?:$/.test(location.protocol)) {
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l);
  if ('serviceWorker' in navigator && window.top === window) quiet(navigator.serviceWorker.register('sw.js'));
}
})();
