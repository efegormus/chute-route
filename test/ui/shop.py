# Buying, cancelling, pending, failing, restoring and refunds, against a stand-in for the phone's store
from ui import *
STORE = """window.__o=JSON.parse(sessionStorage.o||'[]');window.__mode='ok';window.Capacitor={isNativePlatform:()=>true,Plugins:{NativePurchases:{getPurchases:async()=>{if(__mode==='down')throw Error('net');return {purchases:__o}},getProducts:async()=>({products:[{identifier:'unlock_levels',priceString:'$2.99'},{identifier:'unlock_planes',priceString:'$1.99'}]}),purchaseProduct:async o=>{if(__mode==='cancel')throw Object.assign(Error('User cancelled'),{code:'USER_CANCELED'});if(__mode==='pend')return{productIdentifier:o.productIdentifier,purchaseState:'0'};if(__mode==='fail')throw Error('boom');const t={productIdentifier:o.productIdentifier,purchaseState:'1'};__o.push(t);sessionStorage.o=JSON.stringify(__o);return t},restorePurchases:async()=>{},addListener:()=>Promise.resolve({})}}}"""
def main(b):
    pg = page(b, init=STORE); own = lambda: pg.evaluate('Shop.own')
    pg.click('#tMap'); pg.wait_for_timeout(300)
    for mode, word in [('cancel', 'nothing was charged'), ('pend', 'pending'), ('fail', 'try again')]:
        pg.evaluate('m=>__mode=m', mode); pg.click('[data-buy=levels]'); pg.wait_for_timeout(300); t = pg.inner_text('.offer p'); check(f'{mode}: says so and unlocks nothing', word in t and not own()['levels'], t)
    pg.evaluate("__mode='ok'"); pg.click('[data-buy=levels]'); pg.wait_for_timeout(400); check('buying opens every level and removes the offer', own()['levels'] and pg.locator('.lv:disabled').count() == 0 and pg.locator('#mList .offer').count() == 0)
    pg.evaluate("localStorage.removeItem('chute-route-owned')"); pg.reload(); pg.wait_for_timeout(500); check('a new phone gets the purchase back', own()['levels'])
    pg.evaluate("__mode='down'"); pg.evaluate('Shop.refresh()'); pg.wait_for_timeout(200); check('no connection keeps the purchase', own()['levels'])
    pg.evaluate("sessionStorage.o='[]'"); pg.reload(); pg.wait_for_timeout(500); check('a refund takes it away', not own()['levels']); check('no script errors', not pg.errs, pg.errs)
    web = page(b, init="Object.defineProperty(window,'Shop',{configurable:true,set(v){v.on=false;Object.defineProperty(window,'Shop',{value:v})}})"); web.click('#tMap'); web.wait_for_timeout(300); check('nothing is for sale in a browser', web.locator('[data-buy]').count() == 0 and 'phone app' in web.inner_text('.offer'))
run(main)
