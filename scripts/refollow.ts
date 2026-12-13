import { parseArgs } from 'node:util'

import { firstPage, openBrowser } from './lib/browser'
import { firstLine } from './lib/exit-run'
import { pause } from './lib/pause'
import { PRIMARY_FOLLOW_BUTTON } from './lib/selectors'

const { positionals: handles } = parseArgs({
    allowPositionals: true,
    options: {},
})

if (!handles.length) {
    console.error('Usage: bun run refollow <handle> <handle> ...')
    process.exit(1)
}

const ctx = await openBrowser(true)

try {
    const page = await firstPage(ctx)

    for (const handle of handles) {
        await page.goto(`https://x.com/${handle}`, {
            waitUntil: 'domcontentloaded',
        })

        try {
            const btn = page.locator(PRIMARY_FOLLOW_BUTTON).first()

            await btn.waitFor({ timeout: 15000 })
            await btn.click()
            console.log(`followed @${handle}`)
        } catch (error) {
            console.error(
                `no follow button for @${handle} (already following?): ${firstLine(error)}`
            )
        }

        await pause(3000, 6000)
    }
} finally {
    await ctx.close()
}
