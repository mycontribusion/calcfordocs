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

function injectMetadata(html, { title, description, url, image, structuredData, hreflang, breadcrumbs }) {
  let updatedHtml = html;

  // Replace <title>
  if (title) {
    updatedHtml = updatedHtml.replace(/<title>.*?<\/title>/is, `<title>${escapeHtml(title)}</title>`);
  }

  // Meta description
  if (description) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+name=["']description["'][^>]*>/i,
      `<meta name="description" content="${escapeHtml(description)}" />`
    );
  }

  // Open Graph
  if (title) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:title["'][^>]*>/i,
      `<meta property="og:title" content="${escapeHtml(title)}" />`
    );
  }
  if (description) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:description["'][^>]*>/i,
      `<meta property="og:description" content="${escapeHtml(description)}" />`
    );
  }
  if (url) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:url["'][^>]*>/i,
      `<meta property="og:url" content="${escapeHtml(url)}" />`
    );
    updatedHtml = updatedHtml.replace(
      /<link\s+rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${escapeHtml(url)}" />`
    );
  }
  if (image) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']og:image["'][^>]*>/i,
      `<meta property="og:image" content="${escapeHtml(image)}" />`
    );
  }

  // Twitter
  if (title) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:title["'][^>]*>/i,
      `<meta property="twitter:title" content="${escapeHtml(title)}" />`
    );
  }
  if (description) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:description["'][^>]*>/i,
      `<meta property="twitter:description" content="${escapeHtml(description)}" />`
    );
  }
  if (url) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:url["'][^>]*>/i,
      `<meta property="twitter:url" content="${escapeHtml(url)}" />`
    );
  }
  if (image) {
    updatedHtml = updatedHtml.replace(
      /<meta\s+property=["']twitter:image["'][^>]*>/i,
      `<meta property="twitter:image" content="${escapeHtml(image)}" />`
    );
  }

  // Structured Data JSON-LD
  if (structuredData) {
    const jsonLdScript = `<script type="application/ld+json">\n${JSON.stringify(structuredData, null, 2)}\n</script>`;
    updatedHtml = updatedHtml.replace(
      /<script\s+type=["']application\/ld\+json["']>[\s\S]*?<\/script>/i,
      jsonLdScript
    );
  }

  // hreflang tags
  if (hreflang) {
    const hreflangHtml = hreflang
      .map(({ lang, href }) => `<link rel="alternate" hreflang="${escapeHtml(lang)}" href="${escapeHtml(href)}" />`)
      .join('\n    ');
    // Insert before closing </head>
    updatedHtml = updatedHtml.replace(
      /<\/head>/i,
      `    ${hreflangHtml}\n  </head>`
    );
  }

  // Breadcrumb structured data
  if (breadcrumbs) {
    const breadcrumbScript = `<script type="application/ld+json">\n${JSON.stringify(breadcrumbs, null, 2)}\n</script>`;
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
  const description = calc.description
    ? `${calc.name} calculator for healthcare professionals. ${calc.description}`
    : `${calc.name} – free medical calculator. Keywords: ${calc.keywords?.join(', ')}`;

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

  const finalHtml = injectMetadata(templateHtml, {
    title,
    description,
    url,
    image,
    structuredData,
    hreflang,
    breadcrumbs
  });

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
const homepageDescription = 'CalcForDocs: Free, professional medical calculators for doctors and healthcare professionals. Includes GCS, eGFR, BMI, CURB-65, SOFA, and 40+ clinical tools.';
const homepageStructuredData = {
  "@context": "https://schema.org",
  "@type": "MedicalWebPage",
  "name": "CalcForDocs",
  "description": "Professional medical calculators for healthcare providers.",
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

const homepageHtml = injectMetadata(templateHtml, {
  title: homepageTitle,
  description: homepageDescription,
  url: `${BASE_URL}/`,
  image: `${BASE_URL}/calculator-icon.png`,
  structuredData: homepageStructuredData,
  hreflang: homepageHreflang,
  breadcrumbs: homepageBreadcrumbs
});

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
