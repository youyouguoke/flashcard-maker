// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#101a16;--surface:#1b2421;--surface-alt:#223430;--text:#e9efe9;--text-quiet:#9fb0aa;--card:#f7f1e3;--ink:#22302a;--accent:#f2b705;--accent-deep:#e0a704;--rule:#a9c7d4;--line:#6b7a74;--radius:14px;--radius-control:10px}body{background:var(--background);color:var(--text);font-family:'Hanken Grotesk',system-ui,sans-serif;font-size:17px;line-height:1.6}h1,h2,h3{font-family:'Sen','Hanken Grotesk',sans-serif;font-weight:700;line-height:1.15}a{color:var(--text)}::selection{background:var(--accent);color:var(--ink)}@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}";
