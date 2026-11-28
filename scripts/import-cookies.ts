import { join } from 'node:path'
import { chromium } from 'playwright'

const PROFILE = join(import.meta.dir, '..', 'browser-profile')

const [authToken, ct0] = process.argv.slice(2)
if (!authToken) {
    console.log('Kullanım: bun import-cookies.ts <auth_token> [ct0]')
    process.exit(1)
}

const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chromium',
    headless: true,
    viewport: { height: 900, width: 1280 },
})

await ctx.addCookies([
    {
        domain: '.x.com',
        httpOnly: true,
        name: 'auth_token',
        path: '/',
        sameSite: 'None' as const,
        secure: true,
        value: authToken,
    },
    ...(ct0
        ? [
              {
                  domain: '.x.com',
                  name: 'ct0',
                  path: '/',
                  sameSite: 'Lax' as const,
                  secure: true,
                  value: ct0,
              },
          ]
        : []),
])

const page = ctx.pages()[0] ?? (await ctx.newPage())
await page.goto('https://x.com/home', { waitUntil: 'domcontentloaded' })

try {
    await page.waitForSelector('[data-testid="AppTabBar_Profile_Link"]', {
        timeout: 30000,
    })
    console.log('Oturum aktarıldı ✔ unfollow.ts artık bu oturumu kullanacak.')
} catch {
    console.log(
        'Aktarım tutmadı — auth_token değerini kontrol et (tam kopyalandığından emin ol).'
    )
    process.exit(1)
}

await ctx.close()
