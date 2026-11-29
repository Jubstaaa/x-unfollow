import { describe, expect, it } from 'bun:test'

import { parseCookieFile, resolveCookies } from './cookies'

describe('parseCookieFile', () => {
    it('reads key=value lines and skips blanks and comments', () => {
        expect(
            parseCookieFile('# note\nauth_token=abc=\n\n ct0 = xyz \nbad line')
        ).toEqual({ auth_token: 'abc=', ct0: 'xyz' })
    })
})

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

    it('throws without an auth token', () => {
        expect(() => resolveCookies({})).toThrow('auth_token missing')
    })
})
