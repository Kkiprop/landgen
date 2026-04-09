import type { NextApiRequest, NextApiResponse } from 'next';
import { promises as fs } from 'fs';
import path from 'path';

import { createAdminContent, type AdminLandingPageContent } from '../../../../lib/content';
import { isReactViteBlockOutput, syncReactViteGeneratedSite } from '../../../../lib/generated-site';
import {
  type GeneratedSiteDesignPlan,
  type GeneratedSiteMeta,
  getAdminCookieName,
} from '../../../../lib/site-admin';
import {
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
} from '../../../../lib/site-admin-users';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');

interface SiteAiRequestBody {
  prompt?: string;
  draftContent?: unknown;
}

function parseCookies(header: string) {
  return Object.fromEntries(
    header
      .split(';')
      .map((cookie) => cookie.trim())
      .filter(Boolean)
      .map((cookie) => {
        const [key, ...rest] = cookie.split('=');
        return [key, rest.join('=')];
      })
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanGeminiText(text: string) {
  return text.replace(/^```[a-zA-Z]*\n/, '').replace(/```\s*$/g, '').trim();
}

function extractJsonObject(text: string) {
  const cleaned = cleanGeminiText(text);
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No JSON object returned from Gemini');
  }

  return cleaned.slice(start, end + 1);
}

function parseGeminiJson(text: string) {
  const extracted = extractJsonObject(text);

  try {
    return JSON.parse(extracted);
  } catch {
    return JSON.parse(extracted.replace(/,\s*([}\]])/g, '$1'));
  }
}

async function callGeminiText(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini key missing');
  }

  const model = process.env.GEMINI_MODEL || 'models/gemini-2.0-flash';
  const apiBase = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com';
  const url = `${apiBase}/v1beta/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error('Gemini site-ai error', response.status, body);
    throw new Error('Gemini API error');
  }

  const data = (await response.json()) as any;
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined;
  if (!text) {
    throw new Error('No content from Gemini');
  }

  return cleanGeminiText(text);
}

async function callGeminiJson(prompt: string) {
  const raw = await callGeminiText(prompt);

  try {
    return parseGeminiJson(raw);
  } catch {
    const repaired = await callGeminiText(`You repair malformed JSON for a site editing pipeline.
Return only one valid JSON object.
Preserve the original structure and wording as much as possible.
Do not add commentary or markdown fences.

Malformed JSON:
${raw}`);

    return parseGeminiJson(repaired);
  }
}

function normalizeGeneratedComponentSource(source: string) {
  return cleanGeminiText(source)
    .replace(/^```[a-zA-Z]*\s*/i, '')
    .replace(/```\s*$/g, '')
    .trim();
}

let babelStandalonePromise: Promise<any> | null = null;

async function loadBabelStandalone() {
  if (!babelStandalonePromise) {
    const importAtRuntime = new Function('specifier', 'return import(specifier);') as (
      specifier: string
    ) => Promise<any>;

    babelStandalonePromise = importAtRuntime('@babel/standalone').then(
      (module) => module.default || module
    );
  }

  return babelStandalonePromise;
}

async function getGeneratedComponentSyntaxFailure(source: string) {
  const normalized = normalizeGeneratedComponentSource(source);
  const Babel = await loadBabelStandalone();

  try {
    Babel.transform(normalized, {
      presets: [['typescript', { isTSX: true, allExtensions: true }], 'react'],
      filename: 'LandingPage.tsx',
    });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Unable to parse generated JSX.';
  }
}

async function repairEditedComponent(
  code: string,
  syntaxFailure: string,
  instruction: string
) {
  return normalizeGeneratedComponentSource(
    await callGeminiText(`You fix syntax and minor structural issues in an edited TSX landing page.
Return only the corrected complete LandingPage.tsx source.
Preserve the intended site-wide change.
Do not add explanations or markdown fences.

Requested site update:
${instruction}

Compiler failure:
${syntaxFailure}

Broken source:
${code}`)
  );
}

async function ensureAuthorized(req: NextApiRequest, siteId: string) {
  const metaPath = path.join(GENERATED_ROOT, siteId, 'meta.json');
  const rawMeta = await fs.readFile(metaPath, 'utf8');
  const meta = JSON.parse(rawMeta) as GeneratedSiteMeta;
  const cookies = parseCookies(req.headers.cookie || '');
  const cookieValue = cookies[getAdminCookieName(siteId)];
  const admin = await getAuthenticatedSiteAdminFromCookies(
    siteId,
    cookieValue,
    getMainUserCookieValueFromCookieHeader(req.headers.cookie || '')
  );

  return {
    meta,
    allowed: Boolean(admin && (admin.role === 'admin' || admin.role === 'editor')),
  };
}

function buildDesignPlanNote(designPlan?: GeneratedSiteDesignPlan) {
  if (!designPlan) return 'No explicit design plan was stored for this site.';

  const blueprintLines = (designPlan.sectionBlueprints || [])
    .map(
      (blueprint) =>
        `- ${blueprint.section}: objective=${blueprint.objective}; layout=${blueprint.layout}; styling=${blueprint.styling}; mobile=${blueprint.mobile}`
    )
    .join('\n');

  return [
    `Summary: ${designPlan.summary}`,
    `Visual direction: ${designPlan.visualDirection}`,
    `Layout direction: ${designPlan.layoutDirection}`,
    `Hybrid strategy: ${designPlan.hybridStrategy}`,
    blueprintLines ? `Section blueprints:\n${blueprintLines}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildSelectedSectionDesignsNote(meta: GeneratedSiteMeta) {
  const selectedSectionDesigns = meta.debug?.selectedSectionDesigns || [];

  if (!selectedSectionDesigns.length) {
    return 'No section design selections were stored for this site.';
  }

  return selectedSectionDesigns
    .map(
      (selection) =>
        `- ${selection.section}: #${selection.designId} ${selection.name} (${selection.sourceFile})${selection.industryFit?.length ? ` | industry fit: ${selection.industryFit.join(', ')}` : ''}\n  Direction: ${selection.aiPrompt}`
    )
    .join('\n');
}

function buildSiteCodeEditPrompt(args: {
  sitePrompt?: string;
  instruction: string;
  currentCode: string;
  fullDraftContent: AdminLandingPageContent;
  meta: GeneratedSiteMeta;
}) {
  const { sitePrompt, instruction, currentCode, fullDraftContent, meta } = args;

  return `You are editing an existing generated landing page component.
Return only the complete updated LandingPage.tsx source.
Do not use markdown fences.
Keep the component valid TSX.
Modify only what is necessary to implement the requested site update.
If the user names specific sections, focus the meaningful changes there and keep unrelated sections stable.
Do not remove contact form submission semantics or content bindings.
Preserve imports, exports, helper references, and the overall page structure unless the requested update requires a small local adjustment.

Original generation brief:
${sitePrompt || 'No original prompt stored.'}

User instruction for the site:
${instruction}

Stored design plan:
${buildDesignPlanNote(meta.debug?.designPlan)}

Selected section designs:
${buildSelectedSectionDesignsNote(meta)}

Stored research references:
${JSON.stringify(meta.debug?.researchReferences || [], null, 2)}

Current editable content model for the whole page:
${JSON.stringify(fullDraftContent, null, 2)}

Current LandingPage.tsx source:
${currentCode}`;
}

function buildSiteDataPrompt(args: {
  sitePrompt?: string;
  instruction: string;
  fullDraftContent: AdminLandingPageContent;
  meta: GeneratedSiteMeta;
}) {
  const { sitePrompt, instruction, fullDraftContent, meta } = args;

  return `You are updating the editable content model for an existing generated landing page admin.
Return only one valid JSON object representing the full editable site content.
Keep the same overall object shape, including enabled flags and list item enabled flags when present.
Do not use markdown fences.

Original generation brief:
${sitePrompt || 'No original prompt stored.'}

User instruction for the site:
${instruction}

Stored design plan:
${buildDesignPlanNote(meta.debug?.designPlan)}

Selected section designs:
${buildSelectedSectionDesignsNote(meta)}

Current full editable content model:
${JSON.stringify(fullDraftContent, null, 2)}

Requirements:
- Respect the current content object shape.
- Only change the sections the instruction actually requires.
- Preserve enabled flags and slot arrays unless the instruction clearly asks for structural changes.
- Do not invent new top-level keys or array keys.
- Keep URLs relative or anchored where appropriate unless the current data already uses external URLs.
- If the user references sections by name, update those sections and keep unrelated sections close to their current values.
- Do not add code, explanations, or wrapper keys.
`;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
    if (!id) {
      res.status(400).json({ error: 'Site id is required.' });
      return;
    }

    const { allowed, meta } = await ensureAuthorized(req, id);
    if (!allowed) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) as SiteAiRequestBody;
    const instruction = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (!instruction) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const siteDir = path.join(GENERATED_ROOT, id);
    const componentPath = path.join(siteDir, 'LandingPage.tsx');
    const contentPath = path.join(siteDir, 'content.json');
    const useBlockOutput = isReactViteBlockOutput(meta);

    const [rawCode, rawContent] = await Promise.all([
      useBlockOutput ? Promise.resolve('') : fs.readFile(componentPath, 'utf8'),
      fs.readFile(contentPath, 'utf8'),
    ]);

    const persistedContent = JSON.parse(rawContent);
    const adminContent = createAdminContent(persistedContent);
    const fullDraftContent = isObject(body.draftContent)
      ? createAdminContent(body.draftContent)
      : adminContent;

    let updatedCode = rawCode;
    if (!useBlockOutput) {
      const updatedCodePrompt = buildSiteCodeEditPrompt({
        sitePrompt: meta.prompt,
        instruction,
        currentCode: rawCode,
        fullDraftContent,
        meta,
      });

      updatedCode = normalizeGeneratedComponentSource(await callGeminiText(updatedCodePrompt));
      let syntaxFailure = await getGeneratedComponentSyntaxFailure(updatedCode);
      if (syntaxFailure) {
        updatedCode = await repairEditedComponent(updatedCode, syntaxFailure, instruction);
        syntaxFailure = await getGeneratedComponentSyntaxFailure(updatedCode);
      }

      if (syntaxFailure) {
        res.status(500).json({ error: `Gemini returned invalid code: ${syntaxFailure}` });
        return;
      }
    }

    const updatedContentData = await callGeminiJson(
      buildSiteDataPrompt({
        sitePrompt: meta.prompt,
        instruction,
        fullDraftContent,
        meta,
      })
    );

    const nextAdminContent = createAdminContent(
      isObject(updatedContentData) ? updatedContentData : fullDraftContent
    );

    if (useBlockOutput) {
      await Promise.all([
        fs.writeFile(contentPath, JSON.stringify(nextAdminContent, null, 2), 'utf8'),
        syncReactViteGeneratedSite(siteDir, nextAdminContent, meta),
      ]);
    } else {
      await Promise.all([
        fs.writeFile(componentPath, updatedCode, 'utf8'),
        fs.writeFile(contentPath, JSON.stringify(nextAdminContent, null, 2), 'utf8'),
      ]);
    }

    res.status(200).json({
      ok: true,
      content: nextAdminContent,
      previewUpdatedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || 'AI site update failed' });
  }
}