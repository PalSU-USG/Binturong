const title = 'Site maintenance'

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | PalSU USG</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #fffdf8; color: #241a10; font: 1rem/1.6 system-ui, sans-serif; }
  header { background: #f6931e; color: #0e0a06; border-block-end: .25rem solid #70430c; }
  .wrap { inline-size: min(50rem, 100% - 2rem); margin-inline: auto; }
  .identity { display: flex; align-items: center; gap: .75rem; padding-block: 1rem; }
  .identity img { inline-size: 3rem; block-size: auto; }
  .identity p { margin: 0; line-height: 1.3; }
  main { padding-block: clamp(2rem, 9vw, 6rem); }
  h1 { font-size: clamp(2rem, 1.4rem + 2.5vw, 3.5rem); line-height: 1.12; margin-block: 0 .6em; }
  main p { max-inline-size: 54ch; }
</style>
</head>
<body>
<header><div class="wrap identity">
  <img src="/brand/usg-emblem.png" alt="" width="48" height="48">
  <p><strong>Palawan State University</strong><br>University Student Government</p>
</div></header>
<main class="wrap">
  <h1>${title}</h1>
  <p>The PalSU USG website is temporarily unavailable while we carry out maintenance. Please check back later.</p>
</main>
</body>
</html>`

export function maintenanceResponse(method: string, isAPI: boolean): Response {
  const json = isAPI || (method !== 'GET' && method !== 'HEAD')
  return new Response(method === 'HEAD' ? null : json ? JSON.stringify({ error: title }) : page, {
    status: 503,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'",
      'Content-Type': json ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8',
      'Retry-After': '300',
    },
  })
}
