# Lander Technical Documentation

This document explains the purpose and usage of each file in the Lander app codebase.

---

## Project Configuration & Metadata

- **package.json**: Project metadata, dependencies, scripts for build/dev/lint.
- **tsconfig.json**: TypeScript compiler options and project structure.
- **postcss.config.js**: Configures PostCSS with Tailwind and Autoprefixer.
- **tailwind.config.js**: Tailwind CSS configuration, sets up file scanning and theme.
- **next-env.d.ts**: Next.js TypeScript environment declarations (auto-generated).
- **README.md**: High-level overview, setup, and usage instructions.
- **types/babel-standalone.d.ts**: Declares the Babel standalone module for dynamic JSX compilation.

---

## App Directory (Next.js Routing)

- **app/layout.tsx**: Root layout for all pages. Sets up global styles and HTML structure.
- **app/page.tsx**: Home page. Explains the app, features, and provides the prompt form.
- **app/prompt-form.tsx**: Form for submitting a business brief and template selection.
- **app/site/[id]/page.tsx**: Dynamic route for rendering a generated landing page. For new sites it compiles a preview runtime from generated React/Vite blocks; legacy sites still fall back to `LandingPage.tsx`.
- **app/site/[id]/client-runner.tsx**: Client-side component that compiles and renders generated JSX using Babel.
- **app/site/[id]/admin/page.tsx**: Admin panel for editing site content, managing users, and reviewing inquiries.
- **app/api/generate/route.ts**: API route for generating a new site. Handles the brief, industry guidance, AI content generation, and React/Vite block bundle output.

---

## Library Code (Business Logic)

- **lib/content.ts**: Central content model. Defines all types for landing page sections, helpers for normalization, merging, and admin content management.
- Generated landing-page imagery is sourced from user uploads and injected into the shared content model during site creation.
- **lib/generated-site.ts**: Shared helper for block-based generated site output, Vite bundle syncing, and preview runtime creation.
- **lib/site-admin.ts**: Handles admin authentication, password hashing, session management, and site metadata.
- **lib/site-admin-users.ts**: CRUD operations for admin users (create, update, delete, list) and role management.
- **lib/site-inquiries.ts**: Handles contact form inquiries for each generated site (create, list, update status).

---

## Generated Sites (Output)

Each new folder in `generated/<id>/` contains:
- **src/App.tsx**: React Vite app entry that composes reusable blocks.
- **src/blocks.tsx**: Reusable section block components.
- **src/site-data.ts**: Content snapshot and theme config for the exported site.
- **src/styles.css**: Shared generated-site styling.
- **content.json**: JSON content for the site (all sections, text, etc.).
- **meta.json**: Metadata including the original prompt and debug info.
- **admin-users.json** (optional): Admin user records for the site.

Legacy folders may still contain **LandingPage.tsx** and continue to render through the legacy fallback path.

---.

---

## Styling
- **app/globals.css**: Global CSS, includes Tailwind base and custom styles.

---

## Summary

- All routing and UI logic is in the `app/` directory (Next.js app router).
- All business logic, types, and helpers are in `lib/`.
- Generated sites are stored in `generated/` by unique ID.
- Configuration and build tools are in the project root.

For more details on any file, see the inline comments or ask for a deep dive into a specific module.
