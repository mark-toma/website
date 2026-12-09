# Serving the TXT variant with Apache

The build writes an ANSI text rendering next to every page: `_site/<path>/index.html` also gets
`_site/<path>/index.txt`. Both come from the same Markdown source (see [txt-variant-spec.md](./txt-variant-spec.md)).
Apache chooses which one to serve; the site itself does no content negotiation.

> These rules are documentation only and have not been tested against a live Apache instance. Verify them on the dev
> site before using them in production.

## Selection

Serve `index.txt` for directory requests from `curl`, as long as the file exists:

```apache
RewriteEngine On
RewriteCond %{HTTP_USER_AGENT} ^curl/ [NC]
RewriteCond %{REQUEST_FILENAME}index.txt -f
RewriteRule ^(.*/)?$ $1index.txt [L]
```

This is for per-directory context (`.htaccess` in the document root). In `<Directory>` or server context, the rule
pattern and `$1` need a leading `/`.

- Only directory URLs (ending in `/`) are rewritten. `curl https://host/about` receives Apache's redirect to
  `/about/`, so use `curl -L`.
- Add a condition on `%{HTTP:Accept}` if you also want to serve TXT to other non-browser clients.

## Headers

```apache
AddType "text/plain; charset=UTF-8" .txt
Header merge Vary User-Agent
```

`Vary: User-Agent` is required because the site sits behind a CDN proxy. Without it a cache could serve the TXT to
browsers, or the HTML to curl. It requires `mod_headers`.

## Deployment

`npm run deploy:dev` and `deploy:prod` copy `_site/*` with `scp -r`, which does not upload dotfiles. Install the
`.htaccess` separately; this repository does not ship one.

## Development and checks

- `eleventy --serve` cannot switch on User-Agent. Request the file directly, e.g. `curl localhost:8080/about/index.txt`.
- Against a deployed host:

  ```shell
  curl -L https://website-dev.mark-toma.com/about/            # TXT via the rewrite
  curl -sI -A 'Mozilla/5.0' https://website-dev.mark-toma.com/ # still HTML
  curl -s https://website-dev.mark-toma.com/ | cat -v          # inspect escape sequences
  ```

- Links use OSC 8 hyperlinks. Terminals without support (e.g. macOS Terminal.app) show the plain link text.

## Future: plain variant

A plain (no-ANSI) variant can be added as another entry in `lib/txt/ansi.js` that writes `index.plain.txt`, selected
with a query string rule such as:

```apache
RewriteCond %{QUERY_STRING} (^|&)plain(&|$)
RewriteCond %{REQUEST_FILENAME}index.plain.txt -f
RewriteRule ^(.*/)?$ $1index.plain.txt [L]
```

Place it before the `curl` rule.
