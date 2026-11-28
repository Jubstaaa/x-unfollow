# x-unfollow

Walks the accounts you follow on X through a logged-in Playwright browser profile and unfollows them, up to a daily limit.

## Getting started

```bash
bun run setup
bun run login
```

`setup` installs the dependencies and Chromium. `login` opens a browser once so you can sign in; the session is kept in `browser-profile/`.

## Usage

```bash
bun run unfollow
bun run unfollow:watch
bun run refollow <handle> <handle>
```

`unfollow` stops after 150 accounts, or `LIMIT=<n>`, and logs each one to `log.txt`; run it again the next day to continue. `unfollow:watch` does the same with the browser visible. `refollow` follows the handles you pass it again; `refollow-later.txt` is a saved list of such handles.

## License

MIT
