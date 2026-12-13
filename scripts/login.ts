import { firstPage, openBrowser } from './lib/browser'
import { profileLink } from './lib/selectors'

const ctx = await openBrowser(false)
const page = await firstPage(ctx)

try {
    await page.goto('https://x.com/login')
    console.log(
        'Sign in to your X account in the window that opened. It closes by itself once the login is detected.'
    )

    await profileLink(page).waitFor({ timeout: 10 * 60 * 1000 })
    console.log('Session saved. unfollow.ts will now use this session.')
} finally {
    await ctx.close()
}
