import { describe, expect, it } from 'vitest'

import { parseLimit } from './limit'

describe('parseLimit', () => {
    it.each([undefined, ''])('uses the default for %j', value => {
        expect(parseLimit(value)).toBe(150)
    })

    it('reads a positive whole number', () => {
        expect(parseLimit('40')).toBe(40)
    })

    it.each(['0', '-1', 'abc', '2.5'])('rejects %j', value => {
        expect(() => parseLimit(value)).toThrow('LIMIT must be')
    })
})
