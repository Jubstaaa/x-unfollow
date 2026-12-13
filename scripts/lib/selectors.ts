import type { Locator, Page } from 'playwright'

type Scope = Locator | Page

export const profileLink = (page: Page) =>
    page
        .getByRole('navigation')
        .getByRole('link', { exact: true, name: 'Profile' })

export const userCells = (page: Page) =>
    page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')

export const followsYou = (cell: Locator) =>
    cell.getByText('Follows you', { exact: true })

export const unfollowButton = (scope: Scope, handle: string) =>
    scope.getByRole('button', { exact: true, name: `Unfollow @${handle}` })

export const followButton = (scope: Scope, handle: string) =>
    scope.getByRole('button', { exact: true, name: `Follow @${handle}` })

export const confirmUnfollow = (page: Page) =>
    page
        .getByRole('dialog')
        .getByRole('button', { exact: true, name: 'Unfollow' })
