const title = 'Site maintenance'

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | PalSU USG</title>
<style>
  :root {
    color-scheme: light;
    --orange: #f6931e;
    --gold: #ffc61a;
    --ink: #241a10;
    --paper: #faf5ea;
    --panel: #2b1d12;
    --on-panel: #fffbf3;
    --muted-on-panel: #eaddce;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--paper);
    color: var(--ink);
    font: 1rem/1.6 system-ui, sans-serif;
    border-block-start: .35rem solid var(--orange);
  }
  .wrap { inline-size: min(72rem, 100% - clamp(2rem, 8vw, 7rem)); margin-inline: auto; }
  .identity {
    display: flex;
    align-items: center;
    gap: .8rem;
    padding-block: clamp(1rem, 3vw, 1.7rem);
  }
  .identity img { inline-size: clamp(2.75rem, 6vw, 3.25rem); block-size: auto; }
  .identity p { margin: 0; line-height: 1.3; }
  .identity strong { display: block; font-size: clamp(1rem, .91rem + .5vw, 1.22rem); }
  .identity span { font-size: .88rem; }
  main { padding-block: clamp(.45rem, 3.5vw, 3.5rem) clamp(2rem, 7vw, 6rem); }
  .notice {
    display: grid;
    grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
    background: var(--panel);
    color: var(--on-panel);
    border-block-end: .3rem solid var(--orange);
  }
  .message { align-self: center; padding: clamp(1.45rem, 5vw, 4.3rem); }
  .status {
    display: flex;
    align-items: center;
    gap: .55rem;
    margin-block: 0 1rem;
    color: var(--gold);
    font-size: .82rem;
    font-weight: 700;
    letter-spacing: .07em;
    text-transform: uppercase;
  }
  .status::before { content: ''; inline-size: .48rem; block-size: .48rem; border-radius: 50%; background: currentColor; }
  h1 {
    font-size: clamp(2.15rem, 1.65rem + 2.1vw, 3.85rem);
    line-height: 1.07;
    letter-spacing: -.04em;
    margin-block: 0 .4em;
  }
  .description { color: var(--muted-on-panel); max-inline-size: 40ch; margin: 0; }
  figure { position: relative; margin: 0; min-block-size: 22rem; }
  figure img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
  figcaption {
    position: absolute;
    inset-block-end: .7rem;
    inset-inline-start: .7rem;
    background: var(--panel);
    padding: .25rem .55rem;
    color: var(--on-panel);
    font-size: .82rem;
  }
  @media (max-width: 43rem) {
    .notice { grid-template-columns: minmax(0, 1fr); }
    figure { min-block-size: 0; aspect-ratio: 16 / 10; }
  }
</style>
</head>
<body>
<header><div class="wrap identity">
  <img src="/brand/usg-emblem.png" alt="" width="512" height="411">
  <p><strong>Palawan State University</strong><span>University Student Government</span></p>
</div></header>
<main class="wrap">
  <div class="notice">
    <div class="message">
      <p class="status">Temporarily unavailable</p>
      <h1>${title}</h1>
      <p class="description">We’re carrying out maintenance on the PalSU USG website. Please check back later.</p>
    </div>
    <figure>
      <img src="/brand/campus-gate.png" alt="" width="1024" height="768" decoding="async">
      <figcaption>Palawan State University campus entrance</figcaption>
    </figure>
  </div>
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
