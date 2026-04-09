import { promises as fs } from 'fs';
import path from 'path';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { LandingPageContent, toRuntimeContent } from '../../../lib/content';
import { buildReactVitePreviewRuntime, createPreviewContent, deriveRenderableSections, isReactViteBlockOutput } from '../../../lib/generated-site';
import type { GeneratedSiteMeta } from '../../../lib/site-admin';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');

// This client component is responsible for compiling and rendering the JSX string.
const ClientRunner = dynamic(() => import('./client-runner'), { ssr: false });

interface PageProps {
  params: { id: string };
}

interface SiteMeta {
  id: string;
  createdAt: string;
  prompt?: string;
  output?: GeneratedSiteMeta['output'];
  debug?: {
    requestedSections?: string[];
    sectionOrder?: string[];
  };
}

export default async function SitePage({ params }: PageProps) {
  const siteDir = path.join(GENERATED_ROOT, params.id);
  const componentPath = path.join(siteDir, 'LandingPage.tsx');
  const blocksPath = path.join(siteDir, 'src', 'blocks.tsx');
  const metaPath = path.join(siteDir, 'meta.json');
  const contentPath = path.join(siteDir, 'content.json');

  let meta: SiteMeta | undefined;
  let rawContentSource: unknown;

  try {
    const raw = await fs.readFile(metaPath, 'utf8');
    meta = JSON.parse(raw) as SiteMeta;
  } catch {
    // If there is no meta or it cannot be parsed, just render without section metadata.
  }

  try {
    rawContentSource = JSON.parse(await fs.readFile(contentPath, 'utf8'));
  } catch {
    // If there is no structured content yet, render the page without it.
  }

  let code: string;
  let content: LandingPageContent | undefined;

  if (meta && rawContentSource && isReactViteBlockOutput(meta as GeneratedSiteMeta)) {
    let blocksSource: string | undefined;

    try {
      blocksSource = await fs.readFile(blocksPath, 'utf8');
    } catch {
      // Fall back to the built-in blocks module template if the generated source is missing.
    }

    code = buildReactVitePreviewRuntime(blocksSource, rawContentSource, meta as GeneratedSiteMeta);
    content = createPreviewContent(rawContentSource, meta as GeneratedSiteMeta) as LandingPageContent;
  } else {
    try {
      code = await fs.readFile(componentPath, 'utf8');
    } catch {
      notFound();
    }

    try {
      const runtimeContent = toRuntimeContent(rawContentSource) as LandingPageContent;
      const requestedSections = Array.isArray(meta?.debug?.requestedSections) ? meta.debug.requestedSections : [];
      const sectionOrder = Array.isArray(meta?.debug?.sectionOrder) ? meta.debug.sectionOrder : [];
      content = {
        ...runtimeContent,
        selectedSections: deriveRenderableSections(rawContentSource, requestedSections, sectionOrder),
      } as LandingPageContent & { selectedSections: string[] };
    } catch {
      // Ignore content errors for legacy pages and render code-only output.
    }
  }

  return (
    <>
      <ClientRunner
        code={code}
        content={content}
        siteId={params.id}
      />
    </>
  );
}
