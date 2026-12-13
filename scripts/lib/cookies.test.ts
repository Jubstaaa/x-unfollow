import { describe, expect, it } from 'vitest'

import { resolveCookies } from './cookies'

describe('resolveCookies', () => {
    it('prefers the environment over the file', () => {
        expect(
            resolveCookies(
                { X_AUTH_TOKEN: 'env' },
                'auth_token=file\nct0=fromfile'
            )
        ).toEqual({ authToken: 'env', ct0: 'fromfile' })
    })

    it('works from the environment alone', () => {
        expect(resolveCookies({ X_AUTH_TOKEN: 'a', X_CT0: 'b' })).toEqual({
            authToken: 'a',
            ct0: 'b',
        })
    })

    it('reads key=value lines from the file and skips blanks and comments', () => {
        expect(
            resolveCookies(
                {},
                '# note\nauth_token=abc=\n\n ct0 = xyz \nbad line'
            )
        ).toEqual({ authToken: 'abc=', ct0: 'xyz' })
    })

    it('throws without an auth token', () => {
        expect(() => resolveCookies({})).toThrow('auth_token missing')
    })
})
