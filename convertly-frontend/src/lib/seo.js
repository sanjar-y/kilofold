import { BRAND } from '../brand.js';

const upsert = (selector, tag, attrs) => {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  }
  return el;
};

const setMeta = (attr, name, content) => upsert(`meta[${attr}="${name}"]`, 'meta', { [attr]: name }).setAttribute('content', content);

function setJsonLd(id, data) {
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  const script = existing || Object.assign(document.createElement('script'), { id, type: 'application/ld+json' });
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}

export const faqJsonLd = (faq) => faq?.length && {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};

export const breadcrumbJsonLd = (name, url) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: BRAND, item: `${location.origin}/` },
    { '@type': 'ListItem', position: 2, name, item: url },
  ],
});

/** `crumb` is the page name for the BreadcrumbList; omit it on the homepage. */
export function applySeo({ title, description, faq, crumb }) {
  const url = location.origin + location.pathname;
  document.title = title;
  setMeta('name', 'description', description);
  upsert('link[rel="canonical"]', 'link', { rel: 'canonical' }).setAttribute('href', url);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', url);
  setJsonLd('faq-ld', faqJsonLd(faq));
  setJsonLd('breadcrumb-ld', crumb ? breadcrumbJsonLd(crumb, url) : null);
}
