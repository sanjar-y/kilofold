import { Suspense } from 'react';
import { useParams } from 'react-router-dom';
import ToolLayout from '../components/ToolLayout.jsx';
import { toolBySlug } from '../data/tools.js';
import { DEFAULT_RESERVE, TOOL_COMPONENTS, TOOL_RESERVE } from '../tools/index.js';
import { NotFound } from './StaticPages.jsx';

export default function ToolPage() {
  const { slug } = useParams();
  const tool = toolBySlug(slug);
  const Tool = TOOL_COMPONENTS[tool?.base || slug];
  if (!tool || !Tool) return <NotFound />;
  return (
    <ToolLayout tool={tool}>
      <Suspense fallback={<div className={`flex items-center justify-center text-slate-600 ${TOOL_RESERVE[slug] || DEFAULT_RESERVE}`} role="status">Loading tool…</div>}>
        <Tool key={slug} tool={tool} />
      </Suspense>
    </ToolLayout>
  );
}
