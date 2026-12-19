import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Load all env vars (including non-VITE_ prefixed ones) from .env files.
  const env = loadEnv(mode, process.cwd(), "");

  // Build the IZG Solutions footer credit link from environment variables.
  // Falls back to sensible defaults if any variable is missing.
  const izgBaseUrl = env.IZG_BASE_URL || "https://www.izgsolutions.co.za/";
  const izgUtmSource = env.IZG_UTM_SOURCE || "unknown";
  const izgUtmMedium = env.IZG_UTM_MEDIUM || "referral";
  const izgUtmCampaign = env.IZG_UTM_CAMPAIGN || "footer_credit_unknown";

  const izgCreditUrl = `${izgBaseUrl}?utm_source=${izgUtmSource}&utm_medium=${izgUtmMedium}&utm_campaign=${izgUtmCampaign}`;

  // Coming Soon pre-launch mode. When enabled, the full site is replaced by a
  // single-screen placeholder and the page is marked noindex.
  const comingSoon = env.COMING_SOON === "true" || env.VITE_COMING_SOON === "true";

  const ynotUrl = env.VITE_YNOT_URL || "https://www.ynothealth.co.za";
  // Canonical site URL (https + www once the real domain is attached). Until then it falls back to the Vercel address.
  const siteUrl = (env.VITE_SITE_URL || "https://shukuma.vercel.app").replace(/\/$/, "");
  // Only the live site is indexed. Coming-soon builds, Vercel previews and builds marked NOINDEX=true
  // (test uploads) are not. The live site is built on a machine and uploaded to Absolute Hosting, so
  // this does not depend on Vercel: a normal `vite build` is indexable unless one of those applies.
  const isVercelPreview = Boolean(env.VERCEL_ENV) && env.VERCEL_ENV !== "production";
  const indexable = !comingSoon && !isVercelPreview && env.NOINDEX !== "true";
  // An indexable build must know its real address, or the canonical, sitemap and share links
  // would point at the Vercel preview.
  if (mode === "production" && indexable && !env.VITE_SITE_URL) {
    throw new Error("VITE_SITE_URL is not set. Set it in .env.production.local (for example https://www.shukuma.co.za) or build with NOINDEX=true.");
  }

  return {
    root: ".",
    build: {
      outDir: "dist",
    },
    define: {
      __IZG_CREDIT_URL__: JSON.stringify(izgCreditUrl),
    },
    plugins: [seoPlugin({ siteUrl, indexable, comingSoon, ynotUrl }), comingSoon ? comingSoonPlugin({ izgCreditUrl, ynotUrl }) : null],
  };
});

/**
 * Vite plugin that swaps the site for a static Coming Soon placeholder at build
 * time. Replaces the <body> and injects a noindex robots meta + coming-soon
 * title so no full-site content or scripts ship while in pre-launch mode.
 */
function comingSoonPlugin({ izgCreditUrl, ynotUrl }) {
  const year = new Date().getFullYear();
  const instagramUrl = "https://www.instagram.com/shukuma__";

  const body = `
<body class="bg-shukuma-cream text-shukuma-dark font-sans">
  <!-- Accent bars framing the viewport -->
  <div class="fixed top-0 left-0 right-0 h-1 bg-shukuma-gold z-50"></div>
  <div class="fixed bottom-0 left-0 right-0 h-1 bg-shukuma-gold z-50"></div>

  <main class="min-h-screen flex flex-col items-center justify-center text-center px-6 py-16">
    <!-- Logo -->
    <img src="/images/logo.jpg" alt="Shukuma" class="h-48 w-48 rounded-2xl object-contain mx-auto shadow-sm" />

    <!-- Accent divider -->
    <div class="mt-8 mb-8 h-0.5 w-16 bg-shukuma-gold mx-auto"></div>

    <!-- Headline -->
    <h1 class="text-2xl md:text-3xl font-black text-shukuma-dark" style="font-family: 'Eurostile Extended', sans-serif;">
      Our new website is launching soon.
    </h1>

    <!-- Body copy -->
    <p class="mt-3 text-shukuma-muted max-w-md mx-auto text-lg">
      Where fun meets fitness. 52 exercise cards. No gym, no equipment, no excuses.
      The full site is on its way. In the meantime, reach us below.
    </p>

    <!-- Contact card -->
    <div class="mt-10 w-full max-w-sm rounded-2xl border border-shukuma-dark/10 bg-white p-8 text-left shadow-sm">
      <p class="text-shukuma-gold text-xs uppercase tracking-[0.2em] font-semibold mb-5">Get in touch</p>
      <div class="space-y-3 text-sm">
        <div class="flex justify-between gap-4">
          <span class="text-shukuma-dark font-bold">Instagram</span>
          <a href="${instagramUrl}" target="_blank" rel="noopener noreferrer" class="text-shukuma-muted hover:text-shukuma-gold transition-colors">@shukuma__</a>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-shukuma-dark font-bold">Shop</span>
          <a href="${ynotUrl}" target="_blank" rel="noopener noreferrer" class="text-shukuma-muted hover:text-shukuma-gold transition-colors">Get Your Deck</a>
        </div>
      </div>
    </div>

    <!-- Footer credit -->
    <footer class="mt-10">
      <p class="text-shukuma-muted/50 text-xs">&copy; ${year} Shukuma. All rights reserved.</p>
      <p class="text-shukuma-muted/40 text-xs mt-1">
        Built by
        <a href="${izgCreditUrl}" target="_blank" rel="noopener noreferrer" class="text-shukuma-gold/80 hover:text-shukuma-gold transition-colors">IZG Solutions</a>
      </p>
    </footer>
  </main>
</body>`;

  return {
    name: "shukuma-coming-soon",
    // Run after Vite injects the bundled module script so we can strip it -
    // the placeholder is pure static and must not ship the full-site JS.
    enforce: "post",
    transformIndexHtml(html) {
      return (
        html
          // Replace the entire body with the coming-soon placeholder.
          .replace(/<body[\s\S]*<\/body>/, body.trim())
          // Remove the hoisted app bundle so no full-site JS (or analytics) runs.
          .replace(/<script\b[^>]*type="module"[^>]*><\/script>\s*/g, "")
          // Mark the placeholder noindex so search engines don't cache it.
          .replace(
            /<meta name="description"[^>]*>/,
            `<meta name="description" content="Shukuma - our new website is launching soon. Where fun meets fitness." />`
          )
          // Coming-soon title.
          .replace(/<title>[\s\S]*?<\/title>/, "<title>Shukuma - Coming Soon</title>")
      );
    },
  };
}

/**
 * SEO for the static build: fills the canonical, Open Graph and structured data tokens in index.html,
 * sets the robots meta, and writes robots.txt and sitemap.xml with absolute URLs.
 * Coming-soon and non-production builds are noindex and do not expose Open Graph or structured data.
 */
function seoPlugin({ siteUrl, indexable, comingSoon, ynotUrl }) {
  const instagram = "https://www.instagram.com/shukuma__";
  const tiktok = "https://www.tiktok.com/@shukumisa";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Shukuma",
        url: `${siteUrl}/`,
        logo: `${siteUrl}/icon-512.png`,
        sameAs: [instagram, tiktok],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: "Shukuma",
        inLanguage: "en-ZA",
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "Product",
        name: "Shukuma Exercise Cards",
        description: "52 exercise cards. No gym. No equipment. No excuses.",
        image: `${siteUrl}/opengraph-image.png`,
        brand: { "@type": "Brand", name: "Shukuma" },
        url: `${ynotUrl.replace(/\/$/, "")}/product/shukuma-exercise-cards`,
      },
    ],
  };
  return {
    name: "shukuma-seo",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        let out = html
          .replace(/__ROBOTS__/g, indexable ? "index, follow" : "noindex, nofollow")
          .replace(/__SITE_URL__/g, siteUrl)
          .replace(/__JSONLD__/g, JSON.stringify(jsonLd).replace(/</g, "\\u003c"));
        if (comingSoon) {
          // The placeholder must not look like the live site: no canonical, Open Graph, Twitter or structured data
          out = out
            .replace(/\s*<link rel="canonical"[^>]*>/g, "")
            .replace(/\s*<meta (property="og:|name="twitter:)[^>]*>/g, "")
            .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
        }
        return out;
      },
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: indexable
          ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
          : `User-agent: *\nDisallow: /\n`,
      });
      this.emitFile({ type: "asset", fileName: ".htaccess", source: htaccess(siteUrl) });
      if (indexable) {
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${siteUrl}/</loc>\n    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>\n  </url>\n</urlset>\n`,
        });
      }
    },
  };
}

/**
 * .htaccess for shared hosting (Absolute Hosting, Apache or LiteSpeed). Vercel did these things
 * itself: the 404 page, HTTPS, one host name, content types, compression and caching.
 */
function htaccess(siteUrl) {
  const host = new URL(siteUrl).host;
  const bare = host.replace(/^www\./, "");
  const wantsWww = host.startsWith("www.");
  const hostRule = wantsWww
    ? `  # One host name: send ${bare} to ${host}\n  RewriteCond %{HTTP_HOST} ^${bare.replace(/\./g, "\\.")}$ [NC]\n  RewriteRule ^(.*)$ https://${host}/$1 [L,R=301]\n`
    : "";
  return `# Shukuma - static site on shared hosting (Absolute Hosting). Generated by vite.config.js.

# Branded page for missing URLs
ErrorDocument 404 /404.html
DirectoryIndex index.html

<IfModule mod_rewrite.c>
  RewriteEngine On
  # Force HTTPS
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !=https
  RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
${hostRule}</IfModule>

# Content types the server may not know
AddType application/manifest+json .webmanifest
AddType video/mp4 .mp4 .MP4

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/css text/xml
  AddOutputFilterByType DEFLATE text/javascript application/javascript application/json
  AddOutputFilterByType DEFLATE application/manifest+json application/xml image/svg+xml
</IfModule>

# Files in /assets have hashed names that change every build, so they can be cached for a year.
# HTML is never cached, so an upload shows straight away. Pictures and videos for a month:
# give a replaced file a new name or visitors may see the old one.
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType text/javascript "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 month"
  ExpiresByType image/png "access plus 1 month"
  ExpiresByType image/svg+xml "access plus 1 month"
  ExpiresByType image/x-icon "access plus 1 month"
  ExpiresByType video/mp4 "access plus 1 month"
</IfModule>

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>
`;
}
