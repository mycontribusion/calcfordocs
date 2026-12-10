import fs from 'fs';
import path from 'path';

const BUILD_DIR = path.join(process.cwd(), 'build');
const CALCINFO_PATH = path.join(process.cwd(), 'src', 'calculators', 'calcinfo.json');
const PUBLIC_DIR = path.join(process.cwd(), 'public');
const BASE_URL = 'https://calcfordocs.vercel.app';

// Load calculator metadata
let calculators = [];
try {
  const raw = fs.readFileSync(CALCINFO_PATH, 'utf-8');
  calculators = JSON.parse(raw);
} catch (e) {
  console.error('Failed to load calcinfo.json', e);
  process.exit(1);
}

// Read built index.html template
const indexPath = path.join(BUILD_DIR, 'index.html');
let templateHtml = '';
try {
  templateHtml = fs.readFileSync(indexPath, 'utf-8');
} catch (err) {
  console.error('Failed to read build/index.html. Run `npm run build` first.', err);
  process.exit(1);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function firstSentence(text) {
  if (!text) return '';
  const clean = String(text).replace(/\s+/g, ' ').trim();
  const idx = clean.indexOf('. ');
  return (idx === -1 ? clean : clean.slice(0, idx + 1)).trim();
}

// Clean meta description: "{Name} – Calculate {primary output}. Free offline-capable..."
function buildDescription(calc) {
  const output = firstSentence(calc.description).replace(/\.$/, '');
  if (!output) {
    return `${calc.name} – Free offline-capable medical calculator for doctors and healthcare professionals.`;
  }
  const clause = /^(calculate|estimate|convert|assess|determine|compute|evaluate|interpret)/i.test(output)
    ? output
    : `Calculate ${output}`;
  return `${calc.name} – ${clause}. Free offline-capable medical calculator for doctors and healthcare professionals.`;
}

// Crawler-friendly static HTML injected into #root (replaced by React on mount)
function buildStaticRootHtml(calc) {
  const overview = [calc.description, firstSentence(calc.guide)].filter(Boolean).join(' ');
  const related = calculators
    .filter((c) => c.id !== calc.id)
    .map((c) => ({
      c,
      score: (c.keywords || []).filter((k) => (calc.keywords || []).includes(k)).length
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.c);
  const links = related
    .map((c) => `<li><a href="/calc/${escapeHtml(c.id)}">${escapeHtml(c.name)}</a></li>`)
    .join('');
  return `<main><h1>${escapeHtml(calc.name)}</h1><p>${escapeHtml(overview)}</p><nav aria-label="Related calculators"><h2>Related Calculators</h2><ul>${links}</ul></nav></main>`;
}

function buildHomepageRootHtml() {
  const links = calculators
    .map((c) => `<li><a href="/calc/${escapeHtml(c.id)}">${escapeHtml(c.name)}</a></li>`)
    .join('');
  return `<main><h1>CalcForDocs – Free Medical Calculators for Doctors and Healthcare Professionals</h1><p>Offline clinical calculators for clinicians: Pregnancy EDD/EGA, eGFR, BMI, IV Fluid Drop Rate, Pediatric Weight, GCS &amp; 40+ bedside medical tools.</p><nav aria-label="All calculators"><h2>All Medical Calculators</h2><ul>${links}</ul></nav></main>`;
}

function injectRootHtml(html, rootHtml) {
  return html.replace(/<div id="root"><\/div>/, `<div id="root">${rootHtml}</div>`);
}

function injectMetadata(html, { title, description, url, image, structuredData, hreflang, breadcrumbs }) {
  let updatedHtml = html;

  // Replace <title> (data-rh="true" lets react-helmet-async adopt/replace it at runtime)
  if (title) {
    updatedHtml = updatedHtml.replace(/<title>.*?<\/title>/is, `<title data-rh="true">${escapeHtml(title)}</title>`);
  }

  // Meta description
  if (description) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+name=["']description["'][^>]*>/i,
      `<meta data-rh="true" name="description" content="${escapeHtml(description)}" />`
    );
  }

  // Open Graph
  if (title) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:title["'][^>]*>/i,
      `<meta data-rh="true" property="og:title" content="${escapeHtml(title)}" />`
    );
  }
  if (description) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:description["'][^>]*>/i,
      `<meta data-rh="true" property="og:description" content="${escapeHtml(description)}" />`
    );
  }
  if (url) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:url["'][^>]*>/i,
      `<meta data-rh="true" property="og:url" content="${escapeHtml(url)}" />`
    );
    updatedHtml = updatedHtml.replace(
      /<link\s+rel=["']canonical["'][^>]*>/i,
      `<link data-rh="true" rel="canonical" href="${escapeHtml(url)}" />`
    );
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:type["'][^>]*>/i,
      `<meta data-rh="true" property="og:type" content="website" />`
    );
  }
  if (image) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:image["'][^>]*>/i,
      `<meta data-rh="true" property="og:image" content="${escapeHtml(image)}" />`
    );
    // Template also carries og:image:* dimension tags — tag them data-rh too,
    // otherwise react-helmet-async appends duplicates at runtime.
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:image:width["'][^>]*>/i,
      `<meta data-rh="true" property="og:image:width" content="1200" />`
    );
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:image:height["'][^>]*>/i,
      `<meta data-rh="true" property="og:image:height" content="630" />`
    );
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:image:alt["'][^>]*>/i,
      `<meta data-rh="true" property="og:image:alt" content="${escapeHtml(title || '')}" />`
    );
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:image:type["'][^>]*>/i,
      `<meta data-rh="true" property="og:image:type" content="image/png" />`
    );
  }

  // Twitter
  updatedHtml = updatedHtml.replace(
    /<meta\s+property=["']twitter:card["'][^>]*>/i,
    `<meta data-rh="true" property="twitter:card" content="summary_large_image" />`
  );
  if (title) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:title["'][^>]*>/i,
      `<meta data-rh="true" property="twitter:title" content="${escapeHtml(title)}" />`
    );
  }
  if (description) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:description["'][^>]*>/i,
      `<meta data-rh="true" property="twitter:description" content="${escapeHtml(description)}" />`
    );
  }
  if (url) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:url["'][^>]*>/i,
      `<meta data-rh="true" property="twitter:url" content="${escapeHtml(url)}" />`
    );
  }
  if (image) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:image["'][^>]*>/i,
      `<meta data-rh="true" property="twitter:image" content="${escapeHtml(image)}" />`
    );
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:image:alt["'][^>]*>/i,
      `<meta data-rh="true" property="twitter:image:alt" content="${escapeHtml(title || '')}" />`
    );
  }

  // Structured Data JSON-LD
  if (structuredData) {
    const jsonLdScript = `<script data-rh="true" type="application/ld+json">\n${JSON.stringify(structuredData, null, 2)}\n</script>`;
    updatedHtml = updatedHtml.replace(
      /<script\s+type=["']application\/ld\+json["']>[\s\S]*?<\/script>/i,
      jsonLdScript
    );
  }

  // hreflang tags
  if (hreflang) {
    const hreflangHtml = hreflang
      .map(({ lang, href }) => `<link data-rh="true" rel="alternate" hreflang="${escapeHtml(lang)}" href="${escapeHtml(href)}" />`)
      .join('\n    ');
    // Insert before closing </head>
    updatedHtml = updatedHtml.replace(
      /<\/head>/i,
      `    ${hreflangHtml}\n  </head>`
    );
  }

  // Breadcrumb structured data
  if (breadcrumbs) {
    const breadcrumbScript = `<script data-rh="true" type="application/ld+json">\n${JSON.stringify(breadcrumbs, null, 2)}\n</script>`;
    // Insert before closing </head>, after existing JSON-LD
    updatedHtml = updatedHtml.replace(
      /<\/head>/i,
      `    ${breadcrumbScript}\n  </head>`
    );
  }

  return updatedHtml;
}

// Ensure build directory exists
if (!fs.existsSync(BUILD_DIR)) {
  console.error('Build directory not found. Run `npm run build` first.');
  process.exit(1);
}

// Generate prerendered pages for each calculator
const renderedUrls = [];

for (const calc of calculators) {
  const slug = calc.id;
  const url = `${BASE_URL}/calc/${slug}`;
  const image = `${BASE_URL}/calculator-icon.png`;

  const title = `${calc.name} – CalcForDocs`;
  const description = buildDescription(calc);

  const keywords = calc.keywords?.join(', ') || 'medical calculator';

  // Structured data for this calculator page
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    "name": title,
    "description": description,
    "url": url,
    "medicalAudience": "Healthcare Professionals",
    "keywords": keywords,
    "publisher": {
      "@type": "Organization",
      "name": "CalcForDocs",
      "url": BASE_URL,
      "logo": {
        "@type": "ImageObject",
        "url": `${BASE_URL}/logo.png`
      }
    },
    "about": {
      "@type": "MedicalEntity",
      "name": calc.name,
      "description": calc.description
    }
  };

  // Breadcrumb structured data
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": `${BASE_URL}/`
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Medical Calculators",
        "item": `${BASE_URL}/`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": calc.name,
        "item": url
      }
    ]
  };

  // hreflang tags (English default, plus self-reference)
  const hreflang = [
    { lang: "en", href: url },
    { lang: "en-US", href: url },
    { lang: "x-default", href: url }
  ];

  const finalHtml = injectRootHtml(
    injectMetadata(templateHtml, {
      title,
      description,
      url,
      image,
      structuredData,
      hreflang,
      breadcrumbs
    }),
    buildStaticRootHtml(calc)
  );

  // Write to build/calc/:slug/index.html
  const calcDir = path.join(BUILD_DIR, 'calc', slug);
  fs.mkdirSync(calcDir, { recursive: true });
  fs.writeFileSync(path.join(calcDir, 'index.html'), finalHtml);

  renderedUrls.push({
    loc: url,
    lastmod: new Date().toISOString().split('T')[0],
    changefreq: 'monthly',
    priority: 0.8
  });

  console.log(`✓ Prerendered: /calc/${slug}`);
}

// Generate homepage prerendered version too (with full meta)
const homepageTitle = 'CalcForDocs – Free Medical Calculators for Doctors & Healthcare Professionals';
const homepageDescription = 'Offline clinical calculators for clinicians: Pregnancy EDD/EGA, eGFR, BMI, IV Fluid Drop Rate, Pediatric Weight, GCS & 40+ bedside medical tools.';
const homepageStructuredData = {
  "@context": "https://schema.org",
  "@type": "MedicalWebPage",
  "name": "CalcForDocs",
  "description": "Offline clinical calculators for clinicians: Pregnancy EDD/EGA, eGFR, BMI, IV Fluid Drop Rate, Pediatric Weight, GCS & 40+ bedside medical tools.",
  "url": BASE_URL + "/",
  "medicalAudience": "Healthcare Professionals",
  "keywords": "medical calculator, doctor tools, clinical scores, GCS, eGFR, BMI, SOFA, CURB-65",
  "publisher": {
    "@type": "Organization",
    "name": "CalcForDocs",
    "url": BASE_URL,
    "logo": {
      "@type": "ImageObject",
      "url": `${BASE_URL}/logo.png`
    }
  }
};

const homepageBreadcrumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": `${BASE_URL}/`
    }
  ]
};

const homepageHreflang = [
  { lang: "en", href: `${BASE_URL}/` },
  { lang: "en-US", href: `${BASE_URL}/` },
  { lang: "x-default", href: `${BASE_URL}/` }
];

const homepageHtml = injectRootHtml(
  injectMetadata(templateHtml, {
    title: homepageTitle,
    description: homepageDescription,
    url: `${BASE_URL}/`,
    image: `${BASE_URL}/calculator-icon.png`,
    structuredData: homepageStructuredData,
    hreflang: homepageHreflang,
    breadcrumbs: homepageBreadcrumbs
  }),
  buildHomepageRootHtml()
);

fs.writeFileSync(path.join(BUILD_DIR, 'index.html'), homepageHtml);
console.log('✓ Prerendered: / (homepage)');

// Add homepage to sitemap URLs
renderedUrls.unshift({
  loc: `${BASE_URL}/`,
  lastmod: new Date().toISOString().split('T')[0],
  changefreq: 'weekly',
  priority: 1.0
});

// Generate sitemap.xml
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${renderedUrls.map(u => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemap);
console.log(`✓ Generated sitemap.xml with ${renderedUrls.length} URLs`);

console.log('\n🎉 Prerendering complete!');
console.log(`   - ${renderedUrls.length} pages prerendered`);
console.log(`   - Sitemap generated at public/sitemap.xml`);
console.log('\nNext steps:');
console.log('   1. Deploy the build/ folder to Vercel/Netlify');
console.log('   2. Update vercel.json/netlify.toml to serve /calc/:slug/index.html statically');
