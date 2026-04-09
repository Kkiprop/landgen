# Lander

**Lander** is an AI-first landing page generator for Next.js, designed to create high-quality, editable marketing sites from a simple business brief. It combines structured content generation with a reusable React/Vite block system for rapid, editable results.

## Features

- **Block-based site output:** Generated sites are exported as React/Vite source composed from reusable content-driven blocks instead of a single page file.
- **Brief-driven design direction:** The generator derives layout and visual direction directly from the business brief, selected sections, and detected industry context.
- **Editable admin UI:** Each generated site includes a private admin panel for editing content, toggling sections, and managing users and inquiries.
- **Section-based layout:** All content is organized into fixed slots (navigation, hero, about, services, etc.) for easy editing and consistent structure.
- **Role-based access:** Admin, editor, and support roles for site management.
- **Contact/inquiry management:** Built-in inbox for messages submitted from live contact forms.

## How it works

1. Submit a business brief via the prompt form.
2. The generator derives layout direction from the brief, requested sections, and industry guidance, then sends that context to Gemini.
3. The generated site is saved in `generated/<id>/` with:
   - `src/App.tsx` (React Vite app entry)
   - `src/blocks.tsx` (reusable section blocks)
   - `src/site-data.ts` (content + theme snapshot)
   - `content.json` (editable site content)
   - `meta.json` (site metadata)
4. The site is published at `/site/<id>` and can be edited at `/site/<id>/admin`.

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Install dependencies

```bash
npm install
```

### Run the app (development)

```bash
npm run dev
```

### Build for production

```bash
npm run build
```

### Start production server

```bash
npm start
```

## Environment Variables

Create a `.env.local` file in the project root with the following (see `.env.local.example` if present):

- `GEMINI_API_KEY` (required): API key for Gemini content generation
- `GEMINI_MODEL` (optional): Gemini model override
- `GEMINI_API_BASE` (optional): Gemini API base URL
- User-uploaded images are used for generated sites, so no stock-image API key is required.
- `SITE_ADMIN_SESSION_SECRET` (optional): Session secret for admin panel

## Key Files & Folders

- `lib/content.ts`: Content model, normalization, and admin content helpers
- `app/prompt-form.tsx`: Prompt form for business brief collection
- `app/api/generate/route.ts`: Generation pipeline and React/Vite block bundle persistence
- `app/site/[id]/admin/page.tsx`: Full-featured admin editor for generated sites
- `generated/`: Stores generated sites by ID (each with content, meta, and a React/Vite source bundle)

## Folder Structure

- `app/`: Next.js app directory (routes, pages, API)
- `lib/`: Shared logic and content helpers
- `generated/`: Generated site outputs
- `types/`: TypeScript type definitions

## License

MIT (or specify your license here)