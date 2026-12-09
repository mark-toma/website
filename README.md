# Website

My personal website.

See <https://mark-toma.com/website-dev> for the development site.

## Development

```shell
npm install
npm run dev     # build and serve with live reload
npm test        # unit tests and a build smoke test
```

## Text (curl) variant

Every page is also built as ANSI text (`index.txt` next to each `index.html`) from the same Markdown. Apache serves it to
`curl` requests. See [docs/txt-variant-spec.md](docs/txt-variant-spec.md) for the design and
[docs/apache.md](docs/apache.md) for the server configuration.
