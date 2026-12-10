import React from 'react';
import SEO from './SEO';

const BASE_URL = 'https://calcfordocs.vercel.app';

export default function NotFound() {
  return (
    <div className="not-found">
      <SEO
        title="404 – Page Not Found – CalcForDocs"
        description="The page you're looking for doesn't exist. Browse our free medical calculators."
        canonical={`${BASE_URL}/404`}
        noindex
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": "404 – Page Not Found – CalcForDocs",
          "description": "The page you're looking for doesn't exist.",
          "url": `${BASE_URL}/404`,
          "isPartOf": {
            "@type": "WebSite",
            "name": "CalcForDocs",
            "url": BASE_URL
          }
        }}
        breadcrumbs={{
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
              "name": "404 – Page Not Found",
              "item": `${BASE_URL}/404`
            }
          ]
        }}
      />
      <h1>404 – Page Not Found</h1>
      <p>The calculator or page you're looking for doesn't exist.</p>
      <a href="/" className="btn-back">
        ← Return to CalcForDocs Home
      </a>
    </div>
  );
}
