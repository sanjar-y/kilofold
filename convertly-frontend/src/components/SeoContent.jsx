import { Link } from 'react-router-dom';
import { BRAND } from '../brand.js';

/** Crawlable copy shown under every tool and the homepage: intro, unique sections, how it works, FAQ, related tools. */
export default function SeoContent({ heading, tool, faq, related }) {
  const steps = [
    ['Add your files', `Drag and drop ${tool.inputs} onto the page, click to browse, or paste them with Ctrl+V.`],
    ['Choose your options', tool.action],
    ['Download the result', 'Save each file, or grab everything as a single ZIP. You can also send the result straight into another tool without uploading it again.'],
  ];
  return (
    <article className="mt-10 space-y-8 leading-relaxed text-slate-700">
      <section>
        <h2>{heading}</h2>
        <p className="mt-2">{tool.intro}</p>
      </section>
      {tool.sections?.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          {s.p.map((para) => <p key={para.slice(0, 40)} className="mt-2">{para}</p>)}
        </section>
      ))}
      <section>
        <h2>How it works</h2>
        <ol className="mt-3 space-y-3">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-sm font-bold text-white">{i + 1}</span>
              <p><strong className="text-slate-900">{t}.</strong> {d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4">{BRAND} never uploads your files; everything runs in your browser. See the <Link className="text-indigo-700 underline" to="/privacy-policy">Privacy Policy</Link> for details.</p>
      </section>
      <section>
        <h2>Frequently asked questions</h2>
        <dl className="mt-3 space-y-4">
          {faq.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold text-slate-900">{f.q}</dt>
              <dd className="mt-1">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
      {related?.length > 0 && (
        <section>
          <h2>Related tools</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {related.map((t) => (
              <li key={t.slug}>
                <Link to={'/' + t.slug} className="block rounded-lg border border-slate-200 bg-white p-3 hover:border-indigo-300">
                  <span aria-hidden="true">{t.icon}</span> <strong>{t.name}</strong>
                  <span className="block text-sm text-slate-600">{t.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
