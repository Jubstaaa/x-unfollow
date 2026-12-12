const PROFILE_HREF = /^\/(\w+)$/

export const handleFromHref = (href: null | string | undefined) =>
    href ? (PROFILE_HREF.exec(href)?.[1] ?? null) : null

export const userCellXPath = (handle: string) =>
    `xpath=//*[@data-testid="UserCell"][(.//a[@role="link"])[1][@href="/${handle}"]]`
