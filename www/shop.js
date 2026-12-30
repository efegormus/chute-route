/* One-time purchases through Google Play and the App Store. There is no server and no card form:
   the store takes the payment, remembers the purchase and restores it on a new phone.
   In a browser nothing is for sale. On localhost a clearly marked fake store lets you test the flow. */
(function () {
'use strict';
const C = window.Capacitor, native = !!(C && C.isNativePlatform && C.isNativePlatform()), NP = native && C.Plugins && C.Plugins.NativePurchases;
const test = !native && window.top === window && /^(localhost|127\.0\.0\.1)$/.test(location.hostname), KEY = 'chute-route-owned';
const ITEMS = { levels: 'unlock_levels', planes: 'unlock_planes' }; // the same product IDs must exist in both stores
const own = { levels: false, planes: false }, price = {};
try { const o = JSON.parse(localStorage.getItem(KEY)); for (const k in ITEMS) own[k] = !!(o && o[k]); } catch (e) {} // so purchases also work offline
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(own)); } catch (e) {} if (Shop.onchange) Shop.onchange(); };
// Android: "1" means paid (cash payments stay pending for a while). iPhone: a refunded purchase has a revocation date.
const paid = t => !t.revocationDate && (t.purchaseState === undefined || String(t.purchaseState) === '1' || t.purchaseState === 'PURCHASED');
const wait = ms => new Promise(r => setTimeout(r, ms));

const Shop = window.Shop = {
  on: !!NP || test, test, own, price, onchange: null,
  /* Asks the store what this account owns. If the store can't answer, what we knew before stays. */
  async refresh() {
    if (!NP) return true;
    try { const { purchases } = await NP.getPurchases({ productType: 'inapp' }); let changed = false; for (const k in ITEMS) { const has = purchases.some(t => t.productIdentifier === ITEMS[k] && paid(t)); if (has !== own[k]) { own[k] = has; changed = true; } } if (changed) keep(); return true; } catch (e) { return false; }
  },
  async prices() {
    if (test) { price.levels = price.planes = 'Test'; }
    if (NP) try { const { products } = await NP.getProducts({ productIdentifiers: Object.values(ITEMS), productType: 'inapp' }); for (const k in ITEMS) { const p = products.find(p => p.identifier === ITEMS[k]); if (p) price[k] = p.priceString; } } catch (e) {}
    if (Shop.onchange) Shop.onchange();
  },
  /* Returns 'ok', 'cancel', 'pending' or 'fail' */
  async buy(k) {
    if (own[k]) return 'ok';
    if (test) { await wait(600); own[k] = true; keep(); return 'ok'; }
    if (!NP) return 'fail';
    try { const t = await NP.purchaseProduct({ productIdentifier: ITEMS[k], productType: 'inapp', quantity: 1 }); if (!paid(t)) return 'pending'; own[k] = true; keep(); return 'ok'; }
    catch (e) { const s = ((e && e.code) || '') + ' ' + ((e && e.message) || ''); if (/pending/i.test(s)) return 'pending'; await Shop.refresh(); return own[k] ? 'ok' : /cancel/i.test(s) ? 'cancel' : 'fail'; }
  },
  async restore() { if (test) return true; if (!NP) return false; try { await NP.restorePurchases(); } catch (e) { return false; } return Shop.refresh(); }
};
if (NP) { try { const p = NP.addListener('transactionUpdated', () => Shop.refresh()); if (p && p.catch) p.catch(() => {}); } catch (e) {} } // a pending payment that clears later
Shop.refresh(); Shop.prices();
})();
