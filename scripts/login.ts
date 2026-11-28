import { join } from 'node:path'
import { chromium } from 'playwright'

const PROFILE = join(import.meta.dir, '..', 'browser-profile')

const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chromium',
    headless: false,
    viewport: { height: 900, width: 1280 },
})
const page = ctx.pages()[0] ?? (await ctx.newPage())

await page.goto('https://x.com/login')
console.log(
    'Açılan pencerede X hesabına giriş yap. Giriş algılanınca pencere kendiliğinden kapanır.'
)

await page.waitForSelector('[data-testid="AppTabBar_Profile_Link"]', {
    timeout: 10 * 60 * 1000,
})
console.log('Oturum kaydedildi ✔ Artık unfollow.ts bu oturumu kullanacak.')

await ctx.close()
