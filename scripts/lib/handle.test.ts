import { describe, expect, it } from 'vitest'

import { handleFromHref, userCellXPath } from './handle'

describe('handleFromHref', () => {
    it('reads the handle of a profile link', () => {
        expect(handleFromHref('/jack')).toBe('jack')
        expect(handleFromHref('/Some_User1')).toBe('Some_User1')
    })

    it('rejects anything that is not a plain profile link', () => {
        expect(handleFromHref(null)).toBeNull()
        expect(handleFromHref(undefined)).toBeNull()
        expect(handleFromHref('')).toBeNull()
        expect(handleFromHref('/jack/status/1')).toBeNull()
        expect(handleFromHref('/a"]|//*[@x="')).toBeNull()
        expect(handleFromHref('https://x.com/jack')).toBeNull()
    })
})

describe('userCellXPath', () => {
    it('anchors on the first link of the cell, not on any mention', () => {
        expect(userCellXPath('jack')).toBe(
            'xpath=//*[@data-testid="UserCell"][(.//a[@role="link"])[1][@href="/jack"]]'
        )
    })
})
