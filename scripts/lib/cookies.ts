export interface Cookies {
    authToken: string
    ct0: string | undefined
}

export const parseCookieFile = (text: string): Record<string, string> =>
    Object.fromEntries(
        text
            .split('\n')
            .map(line => line.trim())
            .filter(line => line !== '' && !line.startsWith('#'))
            .flatMap(line => {
                const index = line.indexOf('=')

                return index > 0
                    ? [
                          [
                              line.slice(0, index).trim(),
                              line.slice(index + 1).trim(),
                          ],
                      ]
                    : []
            })
    )

export const resolveCookies = (
    env: Record<string, string | undefined>,
    fileText?: string
): Cookies => {
    const fromFile = fileText === undefined ? {} : parseCookieFile(fileText)
    const authToken = env.X_AUTH_TOKEN || fromFile.auth_token

    if (!authToken) {
        throw new Error(
            'auth_token missing: set X_AUTH_TOKEN (and X_CT0) or pass --file <path> with auth_token=... and ct0=... lines'
        )
    }

    return { authToken, ct0: env.X_CT0 || fromFile.ct0 || undefined }
}
