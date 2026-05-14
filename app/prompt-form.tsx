'use client';

import Link from 'next/link';
import React, { useState, useEffect } from 'react';
import { FiArrowLeft, FiArrowRight, FiCheckCircle, FiCopy, FiLoader, FiPlus } from 'react-icons/fi';
import ImageUploadModal from './ImageUploadModal';
import { GENERATION_SECTION_OPTIONS, type GenerationBrief } from '../lib/generation-brief';

type BriefFormState = GenerationBrief;

const websiteTypeOptions = [
  'Landing page', 'Portfolio', 'Business website', 'Blog', 'E-commerce',
  'Restaurant website', 'Agency website', 'SaaS product site', 'Event website', 'Real estate website',
];

const visualStyleOptions = [
  'Bold and modern', 'Minimalist', 'Elegant and premium', 'Playful and vibrant',
  'Corporate and professional', 'Editorial and refined', 'Luxury and cinematic', 'Warm and welcoming',
];

const PRESET_PALETTES = [
  {
    id: 'ocean-sky',
    label: 'Ocean Sky',
    description: 'Bright blue primary with deep navy secondary and clean accent.',
    primary: '#0ea5e9',
    secondary: '#020617',
    accent: '#f97316',
  },
  {
    id: 'forest-gold',
    label: 'Forest Gold',
    description: 'Trustworthy green with warm gold highlight.',
    primary: '#15803d',
    secondary: '#0f172a',
    accent: '#facc15',
  },
  {
    id: 'sunset-glow',
    label: 'Sunset Glow',
    description: 'Orange primary with deep charcoal and soft rose accents.',
    primary: '#ea580c',
    secondary: '#111827',
    accent: '#fb7185',
  },
  {
    id: 'royal-violet',
    label: 'Royal Violet',
    description: 'Purple lead with slate contrast and electric accent.',
    primary: '#7c3aed',
    secondary: '#020617',
    accent: '#22c55e',
  },
  {
    id: 'rose-champagne',
    label: 'Rose Champagne',
    description: 'Refined rose with warm neutrals.',
    primary: '#e11d48',
    secondary: '#1f2937',
    accent: '#fbbf24',
  },
  {
    id: 'solar-gold',
    label: 'Solar Gold',
    description: 'Golden yellow with deep navy and sky accent.',
    primary: '#ca8a04',
    secondary: '#020617',
    accent: '#38bdf8',
  },
  {
    id: 'charcoal-teal',
    label: 'Charcoal Teal',
    description: 'Dark base with teal primary and cyan accent.',
    primary: '#0f766e',
    secondary: '#020617',
    accent: '#06b6d4',
  },
  {
    id: 'sandstone',
    label: 'Sandstone',
    description: 'Warm, soft palette for lifestyle brands.',
    primary: '#f97316',
    secondary: '#292524',
    accent: '#eab308',
  },
];

const PALETTE_SWATCH_CLASSNAMES: Record<string, { primary: string; secondary: string; accent: string }> = {
  'ocean-sky': {
    primary: 'bg-sky-500',
    secondary: 'bg-slate-950',
    accent: 'bg-orange-500',
  },
  'forest-gold': {
    primary: 'bg-green-700',
    secondary: 'bg-slate-900',
    accent: 'bg-yellow-400',
  },
  'sunset-glow': {
    primary: 'bg-orange-600',
    secondary: 'bg-gray-900',
    accent: 'bg-rose-400',
  },
  'royal-violet': {
    primary: 'bg-violet-600',
    secondary: 'bg-slate-950',
    accent: 'bg-green-500',
  },
  'rose-champagne': {
    primary: 'bg-rose-600',
    secondary: 'bg-gray-800',
    accent: 'bg-amber-400',
  },
  'solar-gold': {
    primary: 'bg-yellow-600',
    secondary: 'bg-slate-950',
    accent: 'bg-sky-400',
  },
  'charcoal-teal': {
    primary: 'bg-teal-700',
    secondary: 'bg-slate-950',
    accent: 'bg-cyan-500',
  },
  sandstone: {
    primary: 'bg-orange-500',
    secondary: 'bg-stone-800',
    accent: 'bg-yellow-500',
  },
};

const FORM_STEPS = [
  {
    id: 'basics',
    title: 'Business Basics',
    description: 'Core details about the business and the site you want to generate.',
  },
  {
    id: 'branding',
    title: 'Brand Direction',
    description: 'Choose the overall style and color palette for the generated site.',
  },
  {
    id: 'content',
    title: 'Content And Contact',
    description: 'Pick page sections and add optional contact or guidance details.',
  },
] as const;

const initialBriefForm: BriefFormState = {
  businessName: '',
  websiteType: 'Landing page',
  businessPurpose: '',
  targetAudience: '',
  visualStyle: 'Bold and modern',
  brandColor: PRESET_PALETTES[0].primary,
  brandColorSecondary: PRESET_PALETTES[0].secondary,
  brandColorAccent: PRESET_PALETTES[0].accent,
  sections: ['Hero', 'About', 'Services', 'Contact form', 'Contact info'],
  contactEmail: '',
  phoneNumber: '',
  socialLinks: '',
  additionalNotes: '',
};

function buildPromptFromBrief(form: BriefFormState) {
  const primary = form.brandColor;
  const secondary = form.brandColorSecondary || '';
  const accent = form.brandColorAccent || '';
  const matchedPalette = PRESET_PALETTES.find(
    (palette) =>
      palette.primary.toLowerCase() === (primary || '').toLowerCase() &&
      (!secondary || palette.secondary.toLowerCase() === secondary.toLowerCase()) &&
      (!accent || palette.accent.toLowerCase() === accent.toLowerCase())
  );

  const lines = [
    `Create a ${form.websiteType} for ${form.businessName}.`,
    `Business / website purpose: ${form.businessPurpose}`,
    `Target audience: ${form.targetAudience || 'Not specified. Infer the most likely audience from the business description.'}`,
    `Preferred visual style: ${form.visualStyle}.`,
    matchedPalette
      ? `Brand color palette: ${matchedPalette.label} — primary ${matchedPalette.primary}, secondary ${matchedPalette.secondary}, accent ${matchedPalette.accent}.`
      : secondary || accent
        ? `Brand color palette: primary ${primary}, secondary ${secondary || 'auto'}, accent ${accent || 'auto'}.`
        : `Primary brand color: ${primary}.`,
    `Required sections: ${form.sections.join(', ')}.`,
  ];

  const contactDetails = [
    form.contactEmail ? `Contact email: ${form.contactEmail}` : null,
    form.phoneNumber ? `Phone number: ${form.phoneNumber}` : null,
    form.socialLinks ? `Social links / handles: ${form.socialLinks}` : null,
  ].filter(Boolean);

  if (contactDetails.length > 0) {
    lines.push(`Contact details to include:\n- ${contactDetails.join('\n- ')}`);
  }

  if (form.additionalNotes.trim()) {
    lines.push(`Additional notes / special requirements: ${form.additionalNotes.trim()}`);
  }

  lines.push(
    'Keep the output commercially credible, tailored to this business, and avoid generic placeholder copy. Use the provided business name consistently across the site.'
  );

  return lines.join('\n\n');
}

export default function PromptForm() {
  const [brief, setBrief] = useState<BriefFormState>(initialBriefForm);
  const [currentStep, setCurrentStep] = useState(0);
  const [showImageModal, setShowImageModal] = useState(false);
  // Store id, filename, mimetype, name, alt for each image
  const [images, setImages] = useState<Array<{ id: string; filename: string; mimetype: string; name: string; alt: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [result, setResult] = useState<null | {
    url: string;
    adminUrl: string;
    dashboardUrl: string;
  }>(null);

  const [selectedPaletteId, setSelectedPaletteId] = useState<string>('');

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const res = await fetch('/api/user-images');
        if (res.ok) {
          const data = await res.json();
          // Expect images: [{id, filename, mimetype, name, alt}]
          setImages(Array.isArray(data.images) ? data.images : []);
        }
      } catch (err) {
        console.error("Failed to fetch images", err);
      }
    };
    fetchImages();
  }, []);

  useEffect(() => {
    const match = PRESET_PALETTES.find(
      (palette) =>
        palette.primary.toLowerCase() === (brief.brandColor || '').toLowerCase() &&
        palette.secondary.toLowerCase() === (brief.brandColorSecondary || '').toLowerCase() &&
        palette.accent.toLowerCase() === (brief.brandColorAccent || '').toLowerCase()
    );
    setSelectedPaletteId(match ? match.id : 'custom');
  }, [brief.brandColor, brief.brandColorSecondary, brief.brandColorAccent]);

  async function handleImageUpload(file: File, name: string, alt: string) {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const uploadRes = await fetch('/api/user-images/upload', {
        method: 'POST',
        body: formData,
      });
      if (uploadRes.ok) {
        const data = await uploadRes.json();
        // Save metadata for secure access
        const newImage = {
          id: data.id,
          filename: data.filename,
          mimetype: data.mimetype,
          name,
          alt,
        };
        const newImages = [...images, newImage];
        setImages(newImages);
        // Sync metadata to user doc
        await fetch('/api/user-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ images: newImages }),
        });
      } else {
        throw new Error('Upload failed');
      }
    } catch (err) {
      console.error('Image upload failed', err);
    }
  }

  function updateBriefField<K extends keyof BriefFormState>(field: K, value: BriefFormState[K]) {
    setBrief((current) => ({ ...current, [field]: value }));
  }

  function toggleSection(section: string) {
    setBrief((current) => {
      const sections = current.sections.includes(section)
        ? current.sections.filter((item) => item !== section)
        : [...current.sections, section];
      return { ...current, sections };
    });
  }

  function validateStep(stepIndex: number) {
    if (stepIndex === 0) {
      if (!brief.businessName.trim() || !brief.websiteType.trim() || !brief.businessPurpose.trim()) {
        return 'Please complete the required business details before continuing.';
      }
    }

    if (stepIndex === 2 && brief.sections.length === 0) {
      return 'Please choose at least one section for the website.';
    }

    return null;
  }

  function goToPreviousStep() {
    setError(null);
    setCurrentStep((step) => Math.max(step - 1, 0));
  }

  function goToNextStep() {
    const stepError = validateStep(currentStep);
    if (stepError) {
      setError(stepError);
      return;
    }

    setError(null);
    setCurrentStep((step) => Math.min(step + 1, FORM_STEPS.length - 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (currentStep < FORM_STEPS.length - 1) {
      goToNextStep();
      return;
    }

    setError(null);
    setResult(null);

    const stepError = validateStep(0) || validateStep(2);
    if (stepError) {
      setError(stepError);
      setCurrentStep(validateStep(0) ? 0 : 2);
      return;
    }

    const prompt = buildPromptFromBrief(brief);
    setLoading(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, brief })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to generate');
      }
      const data = await res.json();
      setResult({
        url: data.url,
        adminUrl: data.adminUrl,
        dashboardUrl: data.dashboardUrl || '/dashboard',
      });
    } catch (err: any) {
      setError(err.message || 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  async function copyValue(value: string, field: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      setCopiedField(null);
    }
  }

  return (
    <div className="relative pb-12">
      <ImageUploadModal
        isOpen={showImageModal}
        onClose={() => setShowImageModal(false)}
        onUpload={handleImageUpload} 
      />

      <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Brand assets</h3>
            <p className="text-xs text-slate-500">{images.length} uploaded</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/assets"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400"
            >
              Manage assets
            </Link>
            <button
              type="button"
              onClick={() => setShowImageModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400"
            >
              <FiPlus className="h-3.5 w-3.5" />
              Add asset
            </button>
          </div>
        </div>

        {images.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {images.map((img, idx) => (
              <div key={`${img.id}-${idx}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <img src={`/api/user-images/${img.id}`} alt={img.alt} className="h-10 w-10 rounded-lg border border-slate-100 object-cover" />
                <div className="flex-1 min-w-0">
                  <div className="truncate text-xs font-medium text-slate-900">{img.name}</div>
                  <div className="truncate text-[11px] text-slate-500">{img.alt || 'No alt text'}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
             <p className="text-xs text-slate-400">No assets uploaded.</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                Step {currentStep + 1} of {FORM_STEPS.length}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950">{FORM_STEPS[currentStep].title}</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {FORM_STEPS.map((step, index) => {
                const isActive = index === currentStep;
                const isComplete = index < currentStep;
                return (
                  <div
                    key={step.id}
                    className={
                      isActive
                        ? 'rounded-xl border border-slate-900 bg-slate-900 px-3 py-2'
                        : isComplete
                          ? 'rounded-xl border border-slate-200 bg-white px-3 py-2'
                          : 'rounded-xl border border-slate-200 bg-transparent px-3 py-2'
                    }
                  >
                    <p className={isActive ? 'text-[11px] font-medium text-white' : 'text-[11px] font-medium text-slate-600'}>
                      {index + 1}. {step.title}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {currentStep === 0 && (
            <>
              <QuestionBlock index={1} title="Business Name" required>
                <TextInput
                  value={brief.businessName}
                  onChange={(val) => updateBriefField('businessName', val)}
                  placeholder="e.g. Coastal Bites Restaurant"
                />
              </QuestionBlock>

              <QuestionBlock index={2} title="Website Type" required>
                <SelectInput
                  value={brief.websiteType}
                  options={websiteTypeOptions}
                  onChange={(val) => updateBriefField('websiteType', val)}
                />
              </QuestionBlock>

              <QuestionBlock index={3} title="Business Purpose" required>
                <TextAreaInput
                  value={brief.businessPurpose}
                  onChange={(val) => updateBriefField('businessPurpose', val)}
                  placeholder="Describe what you do and what makes you special..."
                />
              </QuestionBlock>

              <QuestionBlock index={4} title="Target Audience">
                <TextAreaInput
                  value={brief.targetAudience}
                  onChange={(val) => updateBriefField('targetAudience', val)}
                  placeholder="Who is this site trying to reach?"
                />
              </QuestionBlock>
            </>
          )}

          {currentStep === 1 && (
            <>
              <QuestionBlock index={5} title="Visual Style" required>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {visualStyleOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => updateBriefField('visualStyle', option)}
                      className={brief.visualStyle === option
                        ? 'rounded-xl border-2 border-sky-400 bg-white p-3 text-sm font-bold text-sky-700'
                        : 'rounded-xl border border-slate-200 bg-white/80 p-3 text-sm text-slate-600 hover:bg-white'}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </QuestionBlock>

              <QuestionBlock index={6} title="Brand Colors (3-color palette)">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PRESET_PALETTES.map((palette) => {
                    const active = selectedPaletteId === palette.id;
                    const swatches = PALETTE_SWATCH_CLASSNAMES[palette.id];

                    return (
                      <button
                        key={palette.id}
                        type="button"
                        onClick={() => {
                          setSelectedPaletteId(palette.id);
                          setBrief((current) => ({
                            ...current,
                            brandColor: palette.primary as BriefFormState['brandColor'],
                            brandColorSecondary: palette.secondary as BriefFormState['brandColorSecondary'],
                            brandColorAccent: palette.accent as BriefFormState['brandColorAccent'],
                          }));
                        }}
                        className={
                          active
                            ? 'flex items-center justify-between gap-3 rounded-xl border-2 border-sky-400 bg-white p-3 text-left shadow-sm ring-2 ring-sky-50'
                            : 'flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/80 p-3 text-left hover:border-slate-300 hover:bg-white'
                        }
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-slate-900">{palette.label}</p>
                          <p className="text-[11px] text-slate-500">{palette.description}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`h-6 w-6 rounded-full border border-slate-200 ${swatches.primary}`} />
                          <span className={`h-6 w-6 rounded-full border border-slate-200 ${swatches.secondary}`} />
                          <span className={`h-6 w-6 rounded-full border border-slate-200 ${swatches.accent}`} />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Custom palette</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPaletteId('custom')}
                    className={
                      selectedPaletteId === 'custom'
                        ? 'rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold text-white'
                        : 'rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100'
                    }
                  >
                    {selectedPaletteId === 'custom' ? 'Custom selected' : 'Use custom palette'}
                  </button>
                </div>

                {selectedPaletteId === 'custom' && (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Primary</p>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          title="Primary brand color"
                          value={brief.brandColor}
                          onChange={(e) => updateBriefField('brandColor', e.target.value as BriefFormState['brandColor'])}
                          className="h-8 w-8 cursor-pointer rounded-md border border-slate-200 bg-white p-0"
                        />
                        <input
                          type="text"
                          value={brief.brandColor}
                          onChange={(e) => updateBriefField('brandColor', e.target.value as BriefFormState['brandColor'])}
                          className="flex-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-mono text-slate-700"
                          placeholder="#0ea5e9"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Secondary</p>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          title="Secondary brand color"
                          value={brief.brandColorSecondary || '#020617'}
                          onChange={(e) => updateBriefField('brandColorSecondary', e.target.value as BriefFormState['brandColorSecondary'])}
                          className="h-8 w-8 cursor-pointer rounded-md border border-slate-200 bg-white p-0"
                        />
                        <input
                          type="text"
                          value={brief.brandColorSecondary || ''}
                          onChange={(e) => updateBriefField('brandColorSecondary', e.target.value as BriefFormState['brandColorSecondary'])}
                          className="flex-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-mono text-slate-700"
                          placeholder="#020617"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Accent</p>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          title="Accent brand color"
                          value={brief.brandColorAccent || '#f97316'}
                          onChange={(e) => updateBriefField('brandColorAccent', e.target.value as BriefFormState['brandColorAccent'])}
                          className="h-8 w-8 cursor-pointer rounded-md border border-slate-200 bg-white p-0"
                        />
                        <input
                          type="text"
                          value={brief.brandColorAccent || ''}
                          onChange={(e) => updateBriefField('brandColorAccent', e.target.value as BriefFormState['brandColorAccent'])}
                          className="flex-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-mono text-slate-700"
                          placeholder="#f97316"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </QuestionBlock>
            </>
          )}

          {currentStep === 2 && (
            <>
              <QuestionBlock index={7} title="Included Sections" required>
                <div className="flex flex-wrap gap-2">
                  {GENERATION_SECTION_OPTIONS.map((option) => {
                    const section = option.value;
                    return (
                      <button
                        key={section}
                        type="button"
                        onClick={() => toggleSection(section)}
                        className={`rounded-full px-4 py-2 text-xs font-medium transition ${brief.sections.includes(section) ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </QuestionBlock>

              <QuestionBlock index={8} title="Contact Email">
                <TextInput
                  value={brief.contactEmail}
                  onChange={(val) => updateBriefField('contactEmail', val)}
                  placeholder="e.g. hello@yourbrand.com"
                  type="email"
                />
              </QuestionBlock>

              <QuestionBlock index={9} title="Phone Number">
                <TextInput
                  value={brief.phoneNumber}
                  onChange={(val) => updateBriefField('phoneNumber', val)}
                  placeholder="e.g. +1 (555) 123-4567"
                />
              </QuestionBlock>

              <QuestionBlock index={10} title="Social Links">
                <TextAreaInput
                  value={brief.socialLinks}
                  onChange={(val) => updateBriefField('socialLinks', val)}
                  placeholder="Paste one or more social profile URLs, separated by commas or new lines"
                />
              </QuestionBlock>

              <QuestionBlock index={11} title="Additional Notes">
                <TextAreaInput
                  value={brief.additionalNotes}
                  onChange={(val) => updateBriefField('additionalNotes', val)}
                  placeholder="Any specific requests for the AI?"
                />
              </QuestionBlock>
            </>
          )}
        </div>

        {/* Error and Loading */}
        {error && <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium">{error}</div>}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={goToPreviousStep}
            disabled={currentStep === 0 || loading}
            className="inline-flex items-center justify-center gap-2 rounded-[1.25rem] border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiArrowLeft className="h-4 w-4" />
            Previous
          </button>

          <button
            type="submit"
            disabled={loading}
            className="group relative flex w-full items-center justify-center gap-3 rounded-[1.5rem] bg-slate-900 py-4 text-sm font-bold text-white shadow-xl transition-all hover:bg-black disabled:opacity-50 sm:w-auto sm:min-w-[15rem] sm:px-8"
          >
            {loading ? <FiLoader className="h-5 w-5 animate-spin" /> : <FiArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />}
            {loading ? 'Building your site...' : currentStep === FORM_STEPS.length - 1 ? 'Generate My Website' : 'Continue'}
          </button>
        </div>

        {loading && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 px-4 py-2 text-xs text-slate-100 shadow-2xl">
              <FiLoader className="h-4 w-4 animate-spin text-sky-400" />
              <div className="flex flex-col">
                <span className="font-semibold">Generating your site</span>
                <span className="text-[10px] text-slate-400">Assembling copy, layout, and styling. This can take a few moments.</span>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="mt-8 rounded-[2rem] border-2 border-emerald-400 bg-emerald-50/50 p-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center gap-3 text-emerald-800 mb-6">
              <div className="bg-emerald-400 p-2 rounded-full text-white">
                <FiCheckCircle className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">Your site is ready!</h3>
            </div>
            
            <div className="space-y-4">
                <ResultRow label="Live Preview" value={result.url} href={result.url} copied={copiedField === 'preview'} onCopy={() => copyValue(result.url, 'preview')} />
                <ResultRow label="Site Admin" value={result.adminUrl} href={result.adminUrl} copied={copiedField === 'admin'} onCopy={() => copyValue(result.adminUrl, 'admin')} />
                <ResultRow label="Dashboard" value={result.dashboardUrl} href={result.dashboardUrl} copied={copiedField === 'dashboard'} onCopy={() => copyValue(result.dashboardUrl, 'dashboard')} />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

// --- Sub-components (Kept minimal for clarity) ---

function QuestionBlock({ index, title, required, children }: { index: number; title: string; required?: boolean; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center gap-3">
        <span className="text-xs font-medium text-slate-400">{String(index).padStart(2, '0')}</span>
        <h3 className="text-sm font-semibold text-slate-900">{title} {required && <span className="text-rose-500">*</span>}</h3>
      </div>
      {children}
    </section>
  );
}

function TextInput({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (v: string) => void; placeholder: string; type?: string }) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-50 outline-none transition-all"
      placeholder={placeholder}
    />
  );
}

function TextAreaInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={4}
      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-50 outline-none transition-all resize-none"
      placeholder={placeholder}
    />
  );
}

function SelectInput({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <select
      title="Select an option"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-sky-400 focus:bg-white outline-none transition-all cursor-pointer"
    >
      {options.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
    </select>
  );
}

function ResultRow({ label, value, href, copied, onCopy }: { label: string; value: string; href?: string; copied: boolean; onCopy: () => void }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-emerald-100 shadow-sm">
      <div className="flex justify-between items-center mb-1">
        <span className="text-[10px] font-black uppercase tracking-tighter text-emerald-600">{label}</span>
        <button onClick={onCopy} className="text-[10px] font-bold text-slate-400 hover:text-sky-600 flex items-center gap-1">
          <FiCopy className="h-3 w-3" /> {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className="text-xs font-medium text-slate-800 underline decoration-sky-300 truncate block">{value}</a>
      ) : (
        <code className="text-xs font-mono text-slate-800">{value}</code>
      )}
    </div>
  );
}