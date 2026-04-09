import fs from 'fs/promises';
import path from 'path';

const ports = [3001, 3000];
const oneByOnePngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wn0l1sAAAAASUVORK5CYII=';
const pngBuffer = Buffer.from(oneByOnePngBase64, 'base64');

async function findBaseUrl() {
  for (const port of ports) {
    try {
      const res = await fetch(`http://localhost:${port}/`, { redirect: 'manual' });
      if (res.status < 500) {
        return `http://localhost:${port}`;
      }
    } catch {
      // Try the next port.
    }
  }

  throw new Error('No local app instance responded on ports 3001 or 3000. Start the dev server first.');
}

function parseSetCookie(setCookieHeader) {
  if (!setCookieHeader) return [];

  const normalized = setCookieHeader
    .replace(/,(?=\s*[^;=]+=[^;]+)/g, '\n')
    .split('\n')
    .map((value) => value.trim())
    .filter(Boolean);

  return normalized.map((cookie) => cookie.split(';')[0]);
}

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  addFromResponse(response) {
    const header = response.headers.get('set-cookie');
    for (const cookie of parseSetCookie(header)) {
      const [name, value] = cookie.split('=');
      if (name && value !== undefined) {
        this.cookies.set(name, value);
      }
    }
  }

  header() {
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }
}

async function requestJson(url, { method = 'GET', body, cookieJar, headers = {} } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookieJar && cookieJar.header() ? { Cookie: cookieJar.header() } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  cookieJar?.addFromResponse(response);
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) ${url}: ${text}`);
  }

  return payload;
}

async function uploadFile(url, filePath, cookieJar) {
  const form = new FormData();
  const fileBuffer = await fs.readFile(filePath);
  form.append('file', new Blob([fileBuffer], { type: 'image/png' }), path.basename(filePath));

  const response = await fetch(url, {
    method: 'POST',
    headers: cookieJar?.header() ? { Cookie: cookieJar.header() } : undefined,
    body: form,
  });

  cookieJar?.addFromResponse(response);
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(`Upload failed (${response.status}) ${url}: ${text}`);
  }

  return payload;
}

function ensure(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function componentUsesPattern(source, pattern) {
  return pattern.test(source);
}

async function main() {
  const baseUrl = await findBaseUrl();
  const cookieJar = new CookieJar();
  const stamp = Date.now();
  const email = `smoke+${stamp}@example.com`;
  const password = `Pass!${stamp}`;
  const tmpDir = path.join(process.cwd(), '.tmp-smoke-user-images');

  await fs.mkdir(tmpDir, { recursive: true });

  const uploadedImageSpecs = [
    { fileName: 'brand-logo.png', name: 'brand logo', alt: 'Brand mark' },
    { fileName: 'hero-banner.png', name: 'hero banner', alt: 'Hero banner image' },
    { fileName: 'about-office.png', name: 'about office', alt: 'Office interior' },
    { fileName: 'team-portrait-1.png', name: 'team portrait', alt: 'Team portrait one' },
    { fileName: 'project-gallery-1.png', name: 'project gallery', alt: 'Project gallery one' },
  ];

  await requestJson(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    body: { email, password, name: `Smoke Test ${stamp}` },
    cookieJar,
  });

  const uploadedImages = [];
  for (const spec of uploadedImageSpecs) {
    const filePath = path.join(tmpDir, spec.fileName);
    await fs.writeFile(filePath, pngBuffer);
    const upload = await uploadFile(`${baseUrl}/api/user-images/upload`, filePath, cookieJar);
    uploadedImages.push({
      id: upload.id,
      filename: upload.filename,
      mimetype: upload.mimetype,
      name: spec.name,
      alt: spec.alt,
    });
  }

  await requestJson(`${baseUrl}/api/user-images`, {
    method: 'POST',
    body: { images: uploadedImages },
    cookieJar,
  });

  const storedImages = await requestJson(`${baseUrl}/api/user-images`, {
    method: 'GET',
    cookieJar,
  });

  ensure(Array.isArray(storedImages.images), 'Stored user images were not returned as an array.');
  ensure(storedImages.images.length === uploadedImages.length, 'Stored user image count did not match uploads.');

  const generation = await requestJson(`${baseUrl}/api/generate`, {
    method: 'POST',
    body: {
      prompt:
        'Create a premium landing page for Atlas Field Services, a field service company. Use the uploaded images for logo, hero, about, team, and portfolio where appropriate. Include hero, about, team, portfolio, and contact sections only.',
      brief: {
        businessName: 'Atlas Field Services',
        sections: ['hero', 'about', 'team', 'portfolio', 'contact'],
        primaryGoal: 'Generate qualified inbound leads',
        audience: 'Facilities managers and commercial property owners',
        tone: 'clear, credible, premium',
      },
    },
    cookieJar,
  });

  const siteId = generation.url.split('/').filter(Boolean).pop();
  ensure(siteId, 'Generation response did not include a site URL.');

  const generatedDir = path.join(process.cwd(), 'generated', siteId);
  const contentRaw = await fs.readFile(path.join(generatedDir, 'content.json'), 'utf8');
  const metaRaw = await fs.readFile(path.join(generatedDir, 'meta.json'), 'utf8');
  const blocksPath = path.join(generatedDir, 'src', 'blocks.tsx');
  const appPath = path.join(generatedDir, 'src', 'App.tsx');
  const componentRaw = await fs.readFile(
    await fs.access(blocksPath).then(() => blocksPath).catch(() => path.join(generatedDir, 'LandingPage.tsx')),
    'utf8'
  );
  const appRaw = await fs.readFile(
    await fs.access(appPath).then(() => appPath).catch(() => path.join(generatedDir, 'LandingPage.tsx')),
    'utf8'
  );
  const content = JSON.parse(contentRaw);

  const summary = {
    baseUrl,
    siteId,
    uploadedImageCount: uploadedImages.length,
    storedImageCount: storedImages.images.length,
    hasUnsplashMetadata: /"unsplash"\s*:/.test(metaRaw),
    hasImagePlaceholders: /__HERO_IMAGE__|__ABOUT_IMAGE__|__PORTFOLIO_IMAGE_|__TEAM_IMAGE_/.test(componentRaw),
    componentBindsLogoImage: componentUsesPattern(componentRaw, /logoImageUrl/),
    componentBindsHeroImage: componentUsesPattern(componentRaw, /backgroundImageUrl/),
    componentBindsAboutImage: componentUsesPattern(componentRaw, /aboutContent\??\.imageUrl|content\??\.about\??\.imageUrl|about\.imageUrl/),
    appUsesReusableBlocks: /from '\.\/blocks'|from "\.\/blocks"/.test(appRaw),
    heroImageUrl: content.hero?.backgroundImageUrl || '',
    aboutImageUrl: content.about?.imageUrl || '',
    firstTeamImageUrl: content.team?.members?.[0]?.imageUrl || '',
    firstPortfolioImageUrl: content.portfolio?.items?.[0]?.imageUrl || '',
  };

  ensure(!summary.hasUnsplashMetadata, 'Generated meta.json still contains Unsplash metadata.');
  ensure(!summary.hasImagePlaceholders, 'Generated component still contains image placeholder tokens.');
  ensure(summary.componentBindsLogoImage, 'Generated component did not bind logoImageUrl.');
  ensure(summary.componentBindsHeroImage, 'Generated component did not bind backgroundImageUrl for the hero.');
  ensure(summary.componentBindsAboutImage, 'Generated component did not bind about imageUrl.');
  ensure(summary.appUsesReusableBlocks, 'Generated site app did not compose reusable blocks.');
  ensure(summary.heroImageUrl.startsWith('/api/user-images/'), 'Hero image did not resolve to a user image URL.');
  ensure(summary.aboutImageUrl.startsWith('/api/user-images/'), 'About image did not resolve to a user image URL.');
  ensure(summary.firstTeamImageUrl.startsWith('/api/user-images/'), 'Team image did not resolve to a user image URL.');
  ensure(summary.firstPortfolioImageUrl.startsWith('/api/user-images/'), 'Portfolio image did not resolve to a user image URL.');

  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});