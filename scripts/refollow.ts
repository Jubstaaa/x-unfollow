import { join } from 'node:path'
import { chromium } from 'playwright'

const PROFILE = join(import.meta.dir, '..', 'browser-profile')

const handles = process.argv.slice(2)
if (!handles.length) {
    console.log('Kullanım: bun run refollow <handle> <handle> ...')
    process.exit(1)
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const rand = (min: number, max: number) => min + Math.random() * (max - min)

const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chromium',
    headless: true,
    viewport: { height: 900, width: 1280 },
})
const page = ctx.pages()[0] ?? (await ctx.newPage())

for (const handle of handles) {
    await page.goto(`https://x.com/${handle}`, {
        waitUntil: 'domcontentloaded',
    })
    try {
        const btn = page
            .locator('[data-testid="primaryColumn"] [data-testid$="-follow"]')
            .first()
        await btn.waitFor({ timeout: 15000 })
        await btn.click()
        console.log(`followed @${handle}`)
    } catch {
        console.log(
            `follow butonu bulunamadı @${handle} — zaten takipte olabilir`
        )
    }
    await sleep(rand(3000, 6000))
}

await ctx.close()
