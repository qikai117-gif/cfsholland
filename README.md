# CFS Holland Static Site

This repository contains a static archive of `https://www.cfsholland.nl`.

## Structure

- `public/`: static website files for deployment.
- `tools/`: helper scripts for refreshing the static archive and normalizing address text.

## Cloudflare Pages

Use these settings:

- Framework preset: `None`
- Build command: leave empty
- Build output directory: `public`

Current Pages project:

- Project: `cfsholland`
- Default domain: `https://cfsholland.pages.dev`

## Local Preview

Run a local static preview from the repository root:

```bash
python3 -m http.server 8787 --directory public
```

Then open:

```text
http://127.0.0.1:8787/
```

Do not preview the site by opening `public/index.html` directly with `file://`, because root-relative CSS and image paths need an HTTP server.

## Maintenance

Refresh the static archive:

```bash
node tools/scrape-static-site.mjs
node tools/unify-address.mjs
```

Current unified address:

```text
Voltastraat 9, Zevenaar, The Netherlands
```
