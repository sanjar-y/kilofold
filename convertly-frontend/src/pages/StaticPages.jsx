import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND, BUILD_DATE, CONTACT_EMAIL, CONTACT_ENDPOINT } from '../brand.js';
import { buttonClass, inputClass } from '../components/ui.jsx';
import { useSeo } from '../lib/hooks.js';

// Keep titles and descriptions in sync with ToolCatalog.STATIC_PAGES (Java).
function Page({ title, description, h1, crumb, children }) {
  useSeo({ title, description, crumb });
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">{h1}</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-slate-700 [&_a]:text-indigo-700 [&_a]:underline [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-900 [&_ul]:list-disc [&_ul]:pl-6">{children}</div>
    </div>
  );
}

const ContactLine = () => (CONTACT_EMAIL
  ? <>write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or use our <Link to="/contact">contact form</Link></>
  : <>use our <Link to="/contact">contact form</Link></>);

export function About() {
  return (
    <Page title={`About ${BRAND} - Free, Private File Tools`} h1={`About ${BRAND}`} crumb="About"
      description={`Learn how ${BRAND} converts and compresses files entirely in your browser so nothing is ever uploaded.`}>
      <p>{BRAND} is a set of free file tools for the everyday jobs that usually send you hunting through ad-filled websites: shrinking a photo so it fits a form, turning an iPhone picture into a JPG, merging two PDFs into one, or making a QR code for a Wi-Fi network.</p>
      <h2>Why it runs in your browser</h2>
      <p>Most online converters upload your file to a server, process it there and send it back. That is slow on a weak connection, and it means a stranger&apos;s computer briefly holds your passport scan, your invoice or your family photos. {BRAND} works differently: each tool is JavaScript that runs inside your own browser tab. Your files are never sent to us, so there is nothing for us to store, inspect or lose. Once a page has loaded you can even disconnect from the internet and keep working.</p>
      <h2>What you can do here</h2>
      <ul>
        <li>Compress images, or shrink them to an exact size in kilobytes for upload forms.</li>
        <li>Convert WebP, HEIC, JPG and PNG, resize for social media and build multi-size favicons.</li>
        <li>Turn images into a PDF, turn PDF pages into images, merge PDFs and split them by page range.</li>
        <li>Generate QR codes for links, text and Wi-Fi, and create or open ZIP archives.</li>
      </ul>
      <h2>Limits you should know about</h2>
      <p>Because your own device does the work, very large files (several hundred megabytes) can be slow on older phones, and a few formats depend on what your browser supports. Where a limit applies, the tool tells you instead of failing silently. Password-protected PDFs and encrypted ZIP files cannot be opened.</p>
      <h2>How the site is funded</h2>
      <p>{BRAND} is funded by advertising. Where ads are shown, they sit in clearly labelled boxes away from the buttons you need, and they are the reason the tools are free, without accounts, watermarks or daily limits. You can read how ads and cookies work in our <Link to="/privacy-policy">Privacy Policy</Link>.</p>
      <h2>Tell us what you need</h2>
      <p>Found a bug, or want a tool we do not have yet? {ContactLine()}. We read every message.</p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title={`Privacy Policy - ${BRAND}`} h1="Privacy Policy" crumb="Privacy Policy"
      description={`${BRAND} processes files locally in your browser. Read how we handle cookies, advertising and your data.`}>
      <p><em>Last updated: {BUILD_DATE}</em></p>
      <h2>Your files stay on your device</h2>
      <p>All file conversions, compressions, PDF operations and ZIP operations on {BRAND} run locally in your web browser. Your files are never uploaded to, stored on or processed by our servers, and we cannot see them. File names and contents are also never included in any analytics or advertising request we control.</p>
      <h2>Information we collect</h2>
      <ul>
        <li><strong>Hosting and security data.</strong> {BRAND} is delivered through Cloudflare. To serve the site, protect it from abuse and measure traffic, Cloudflare processes each request, including your IP address, browser type, the page requested and a timestamp. Cloudflare handles this data under its own <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener noreferrer">privacy policy</a>. We do not combine it with any other information about you.</li>
        <li><strong>Contact form.</strong> If you write to us, we receive the name, e-mail address and message you submit. The form is handled by Formspree (<a href="https://formspree.io/legal/privacy-policy/" rel="noopener noreferrer">privacy policy</a>), which passes your message to our mailbox. We use it only to reply and to improve the site, and we delete messages after the conversation is finished, normally within 12 months.</li>
      </ul>
      <h2>Local storage and offline use</h2>
      <p>We use your browser&apos;s local storage to remember tool settings, such as your last quality slider position, and a service worker to cache the site so that pages you have visited keep working offline. This data stays in your browser, is not sent to us, and you can clear it at any time in your browser settings.</p>
      <h2>Cookies and advertising</h2>
      <p>{BRAND} is funded by advertising, and where ads are shown they are served by Google AdSense. Google and its third-party vendors use cookies and similar technologies to serve ads based on your previous visits to this and other websites. Google&apos;s use of advertising cookies enables it and its partners to serve ads to you based on your visit to our site and other sites on the internet.</p>
      <p>Visitors in the European Economic Area, the United Kingdom and Switzerland are shown a consent message from Google&apos;s certified consent management platform before personalised ads are served, and can change their choice at any time with the &ldquo;Privacy settings&rdquo; link in the footer. You can also opt out of personalised advertising at <a href="https://adssettings.google.com" rel="noopener noreferrer">Google Ads Settings</a>, at <a href="https://www.aboutads.info" rel="noopener noreferrer">aboutads.info</a> or at <a href="https://www.youronlinechoices.eu" rel="noopener noreferrer">youronlinechoices.eu</a>. To learn how Google uses data from sites that use its services, see <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer">policies.google.com/technologies/partner-sites</a>.</p>
      <h2>Your rights</h2>
      <p>Depending on where you live, you may have the right to access, correct or delete personal data we hold about you, to object to its processing and to complain to your data protection authority. Because we hold very little data, the simplest way to exercise these rights is to {ContactLine()}.</p>
      <h2>Children</h2>
      <p>{BRAND} is not directed at children under 13 and we do not knowingly collect their personal data. If you believe a child has sent us personal information, contact us and we will delete it.</p>
      <h2>Changes and contact</h2>
      <p>We may update this policy and will change the date above when we do. Questions? {ContactLine()}.</p>
    </Page>
  );
}

export function Contact() {
  const empty = { name: '', email: '', message: '', website: '' };
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState('idle');
  const opened = useRef(Date.now());
  useEffect(() => { opened.current = Date.now(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    try {
      // Spring Boot backend by default; a form service such as Formspree for the static build.
      const external = CONTACT_ENDPOINT.startsWith('https://');
      const elapsedMs = Date.now() - opened.current;
      if (external && (form.website || elapsedMs < 3000)) { setStatus('sent'); setForm(empty); return; } // silently drop bots
      const res = await fetch(CONTACT_ENDPOINT || '/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(external ? { name: form.name, email: form.email, message: form.message } : { ...form, elapsedMs }),
      });
      if (res.status === 429) { setStatus('limited'); return; }
      if (!res.ok) throw new Error(res.status);
      setStatus('sent');
      setForm(empty);
    } catch {
      setStatus('error');
    }
  };

  return (
    <Page title={`Contact ${BRAND} - Feedback & Support`} h1="Contact Us" crumb="Contact"
      description={`Questions, bug reports or tool ideas? Get in touch with the ${BRAND} team.`}>
      <p>Found a bug or want a new tool? Send us a message. Please do not attach files; we never need them.{CONTACT_EMAIL && <> You can also e-mail <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</>}</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium">Name<input required maxLength={100} className={inputClass} value={form.name} onChange={set('name')} autoComplete="name" /></label>
        <label className="block text-sm font-medium">E-mail<input required type="email" maxLength={200} className={inputClass} value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label className="block text-sm font-medium">Message<textarea required rows={5} maxLength={3000} className={inputClass} value={form.message} onChange={set('message')} /></label>
        <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.website} onChange={set('website')} name="website" />
        <button disabled={status === 'sending'} className={buttonClass.primary}>{status === 'sending' ? 'Sending…' : 'Send message'}</button>
        <p role="status" className="min-h-[1.25rem] text-sm">
          {status === 'sent' && <span className="text-emerald-800">Thanks! Your message was sent.</span>}
          {status === 'limited' && <span className="text-red-700">You have sent several messages recently. Please try again later.</span>}
          {status === 'error' && <span className="text-red-700">Something went wrong. Please check your details and try again later.</span>}
        </p>
      </form>
    </Page>
  );
}

export function NotFound() {
  useSeo({ title: `Page not found - ${BRAND}`, description: "The page you are looking for does not exist." });
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-slate-700">That page does not exist. <Link className="text-indigo-700 underline" to="/">Browse all tools</Link>.</p>
    </div>
  );
}
