/* Bridges the web game to the phone when it runs inside the Capacitor app. In a browser it only adds offline support. */
(function () {
'use strict';
const C = window.Capacitor, native = !!(C && C.isNativePlatform && C.isNativePlatform()), P = (C && C.Plugins) || {}, KEY = 'chute-route-1';
const quiet = p => { if (p && p.catch) p.catch(() => {}); };
window.Native = {
  on: native, reminders: !!(native && P.LocalNotifications),
  /* One gentle reminder at 7 pm for the next seven days, counted from the last visit. After a week without playing it goes quiet. */
  async remind(on, ask) {
    const L = native && P.LocalNotifications; if (!L) return false;
    try {
      await L.cancel({ notifications: [1, 2, 3, 4, 5, 6, 7].map(id => ({ id })) }); if (!on) return true;
      let p = await L.checkPermissions(); if (p.display !== 'granted') { if (!ask) return false; p = await L.requestPermissions(); if (p.display !== 'granted') return false; }
      await L.schedule({ notifications: [1, 2, 3, 4, 5, 6, 7].map(id => { const at = new Date(); at.setDate(at.getDate() + id); at.setHours(19, 0, 0, 0); return { id, title: 'Today’s flight is boarding', body: 'A new daily puzzle is ready.', schedule: { at } }; }) }); return true;
    } catch (e) { return false; }
  },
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
  if ('serviceWorker' in navigator) quiet(navigator.serviceWorker.register('sw.js'));
}
})();
