const title = 'Site maintenance'

// Standalone 503 page aligned with binturong-open-usg/src/app/(frontend)/tokens.css:
// Official USG palette (#F6931E orange authority band with #000000 text, #70430C deep brown
// nav/footer band with #FFFFFF text, #FFC61A gold accent, 0.25rem radius) in both light and dark.
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | PalSU USG</title>
<style>
  :root {
    color-scheme: light dark;
    --brand: #f6931e;
    --brand-deep: #70430c;
    --accent-gold: #ffc61a;
    --on-brand: #000000;
    --on-brand-deep: #ffffff;
    --bg: #ffffff;
    --surface: #f7f7f7;
    --fg: #171717;
    --muted: #525252;
    --border: #e5e5e5;
    --radius: 0.25rem;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #1c1611;
      --surface: #251d17;
      --fg: #f7f3ee;
      --muted: #c9bfb5;
      --border: #3d3127;
    }
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    min-block-size: 100svh;
    background: var(--bg);
    color: var(--fg);
    font: 1rem/1.6 system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  body {
    display: flex;
    flex-direction: column;
  }
  .container {
    inline-size: min(76rem, 100% - clamp(2rem, 6vw, 4rem));
    margin-inline: auto;
  }
  .site-authority {
    background: var(--brand);
    color: var(--on-brand);
    padding-block: 0.85rem;
  }
  .wordmark {
    display: flex;
    align-items: center;
    gap: 0.85rem;
  }
  .wordmark img {
    inline-size: clamp(2.5rem, 4.5vw, 3.1rem);
    block-size: auto;
    flex-shrink: 0;
  }
  .wordmark p {
    margin: 0;
    line-height: 1.25;
  }
  .wordmark strong {
    display: block;
    font-size: clamp(1.05rem, 0.95rem + 0.5vw, 1.3rem);
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .wordmark span {
    display: block;
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .site-navband {
    background: var(--brand-deep);
    color: var(--on-brand-deep);
    border-block-end: 3px solid var(--accent-gold);
    padding-block: 0.6rem;
    font-size: 0.875rem;
    font-weight: 600;
  }
  main {
    flex: 1;
    display: flex;
    align-items: center;
    padding-block: clamp(2rem, 6vw, 4.5rem);
  }
  .notice-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.95fr);
    gap: clamp(1.5rem, 4vw, 3rem);
    align-items: center;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: var(--accent-gold);
    color: #171717;
    border-inline-start: 4px solid var(--brand-deep);
    padding: 0.25rem 0.7rem;
    font-size: 0.8125rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin-block: 0 1.1rem;
  }
  h1 {
    margin: 0 0 0.85rem;
    font-size: clamp(1.85rem, 1.35rem + 2vw, 2.85rem);
    line-height: 1.12;
    letter-spacing: -0.025em;
    font-weight: 800;
  }
  .lead {
    margin: 0 0 1.25rem;
    font-size: 1.0625rem;
    color: var(--fg);
    max-inline-size: 46ch;
  }
  .meta {
    margin: 0;
    padding-block-start: 1rem;
    border-block-start: 1px solid var(--border);
    font-size: 0.875rem;
    color: var(--muted);
    max-inline-size: 52ch;
  }
  figure {
    margin: 0;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
  }
  figure img {
    display: block;
    inline-size: 100%;
    block-size: auto;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    object-position: center 35%;
  }
  figcaption {
    padding: 0.65rem 0.9rem;
    font-size: 0.8125rem;
    color: var(--muted);
    border-block-start: 1px solid var(--border);
  }
  .site-footer {
    margin-block-start: auto;
    background: var(--brand-deep);
    color: var(--on-brand-deep);
    border-block-start: 4px solid var(--accent-gold);
    padding-block: 1.1rem;
    font-size: 0.875rem;
  }
  .footer-inner {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.5rem;
    justify-content: space-between;
    align-items: center;
  }
  .footer-inner p {
    margin: 0;
  }
  .footer-note {
    opacity: 0.88;
  }
  @media (max-width: 48rem) {
    .notice-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
</head>
<body>
<header>
  <div class="site-authority">
    <div class="container wordmark">
      <img src="/brand/usg-emblem.png" alt="" width="512" height="411">
      <p>
        <strong>Palawan State University</strong>
        <span>University Student Government</span>
      </p>
    </div>
  </div>
  <div class="site-navband">
    <div class="container">Service notice: Scheduled maintenance</div>
  </div>
</header>
<main>
  <div class="container notice-grid">
    <section>
      <p class="badge">Temporarily unavailable</p>
      <h1>${title}</h1>
      <p class="lead">We are carrying out scheduled maintenance on the PalSU University Student Government website. Public pages, records, and staff sign-in will return shortly.</p>
      <p class="meta">HTTP 503 Service Unavailable. No action is needed from visitors; please refresh and check back in a few minutes.</p>
    </section>
    <figure>
      <img src="/brand/campus-gate.png" alt="Palawan State University main campus entrance" width="1024" height="768" decoding="async">
      <figcaption>Palawan State University main campus, Puerto Princesa</figcaption>
    </figure>
  </div>
</main>
<footer class="site-footer">
  <div class="container footer-inner">
    <p><strong>Palawan State University</strong> · University Student Government</p>
    <p class="footer-note">Public portal and institutional records archive</p>
  </div>
</footer>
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
