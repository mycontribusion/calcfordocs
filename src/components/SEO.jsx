import React from 'react';
import { Helmet } from 'react-helmet-async';

const BASE_URL = 'https://calcfordocs.vercel.app';

export function SEO({
  title,
  description,
  canonical,
  image = `${BASE_URL}/calculator-icon.png`,
  keywords,
  type = 'website',
  structuredData,
  breadcrumbs,
  hreflang = [
    { lang: 'en', href: `${BASE_URL}/` },
    { lang: 'en-US', href: `${BASE_URL}/` },
    { lang: 'x-default', href: `${BASE_URL}/` }
  ],
  noindex = false
}) {
  const pageUrl = canonical || `${BASE_URL}/`;

  const metaTags = [
    { name: 'description', content: description },
    ...(keywords ? [{ name: 'keywords', content: keywords }] : []),
    ...(noindex ? [{ name: 'robots', content: 'noindex, nofollow' }] : []),
    { property: 'og:type', content: type },
    { property: 'og:url', content: pageUrl },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: image },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: title },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'twitter:card', content: 'summary_large_image' },
    { property: 'twitter:url', content: pageUrl },
    { property: 'twitter:title', content: title },
    { property: 'twitter:description', content: description },
    { property: 'twitter:image', content: image },
    { property: 'twitter:image:alt', content: title }
  ];

  return (
    <Helmet>
      <title>{title}</title>
      {metaTags.map((tag, i) => (
        <meta key={i} {...tag} />
      ))}
      <link rel="canonical" href={pageUrl} />
      {hreflang.map((h, i) => (
        <link key={i} rel="alternate" hrefLang={h.lang} href={h.href} />
      ))}
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData, null, 2)}
        </script>
      )}
      {breadcrumbs && (
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbs, null, 2)}
        </script>
      )}
    </Helmet>
  );
}

export default SEO;
