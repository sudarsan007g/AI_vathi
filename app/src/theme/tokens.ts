/**
 * AI Vathi — Human-Centered Design System Tokens
 *
 * Designed for calm, focused, editorial textbook learning.
 * Avoids generic AI sparkles, neon glows, and bulbous UI.
 */

export const Palette = {
  // Deep scholarly dark tones
  bg: '#0A0F1D',           // Deep midnight ink canvas
  surface: '#111827',      // Primary workspace / study desk surface
  surfaceElevated: '#172136', // Modals, popovers, active selection
  surfaceSubtle: '#0D1424', // Inset sections, formula boxes

  // Dividers and structural rules
  border: '#1F293D',
  borderStrong: '#2E3D59',
  borderFocus: '#3B82F6',

  // Typography hierarchy
  textPrimary: '#F1F5F9',   // Crisp reading text
  textSecondary: '#94A3B8', // Supporting explanations, subtitles
  textMuted: '#64748B',     // Metadata, captions, counters
  textInverse: '#0B0F19',

  // Scholarly Brand Colors (Restrained, Academic, Trustworthy)
  brandPrimary: '#2563EB',  // Scholarly cobalt
  brandHover: '#1D4ED8',
  brandLight: 'rgba(37, 99, 235, 0.12)',

  // Subject Identifiers (Editorial, not neon)
  subjectMath: '#38BDF8',
  subjectPhysics: '#818CF8',
  subjectChemistry: '#34D399',
  subjectBiology: '#10B981',
  subjectHistory: '#FBBF24',
  subjectLiterature: '#F472B6',

  // Semantic Feedback
  success: '#10B981',
  successBg: 'rgba(16, 185, 129, 0.1)',
  successBorder: 'rgba(16, 185, 129, 0.3)',

  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.1)',
  warningBorder: 'rgba(245, 158, 11, 0.3)',

  error: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.1)',
  errorBorder: 'rgba(239, 68, 68, 0.3)',
};

export const Typography = {
  // Reading widths optimized for focus
  maxReadingWidth: 760,
  maxContentWidth: 880,

  // Editorial font scale
  display: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  h1: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
  },
  h2: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
  },
  h3: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 25,
    fontWeight: '400' as const,
  },
  bodyTamil: {
    fontSize: 15,
    lineHeight: 28, // Extra line-height to give Tamil glyphs breathing room
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  meta: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600' as const,
    letterSpacing: 0.5,
  },
};

export const Radii = {
  sm: 6,
  md: 10,
  lg: 14,
  full: 9999,
};
