/**
 * Extensible Card Schema & Registry.
 * Add new presets, formats, element definitions, custom modules, or export image variants here
 * so future features plug directly into the editor, renderer, and PHP backend.
 */

export const CARD_FORMATS = [
  { id: 'cr80-portrait', label: 'CR80 Standard (Portrait)', widthMm: 54, heightMm: 85.6, orientation: 'portrait' },
  { id: 'cr80-landscape', label: 'CR80 Standard (Landscape)', widthMm: 85.6, heightMm: 54, orientation: 'landscape' },
  { id: 'event-portrait', label: 'Event / Conference Badge', widthMm: 76, heightMm: 102, orientation: 'portrait' },
  { id: 'square-pass', label: 'Square Access Pass', widthMm: 70, heightMm: 70, orientation: 'portrait' },
  { id: 'custom', label: 'Custom Dimensions (mm)', widthMm: 60, heightMm: 95, orientation: 'portrait' },
];

export const FONT_FAMILIES = [
  { id: 'Inter, system-ui, -apple-system, sans-serif', label: 'Inter / Clean Sans' },
  { id: '"Poppins", "Segoe UI", sans-serif', label: 'Poppins / Geometric' },
  { id: 'Georgia, "Times New Roman", serif', label: 'Georgia / Classic Serif' },
  { id: '"JetBrains Mono", "Consolas", monospace', label: 'Monospace / Tech' },
];

export const IMAGE_EXPORT_VARIANTS = [
  { id: 'png', label: 'PNG (.png)', mime: 'image/png', ext: 'png', description: 'Lossless transparent-ready raster' },
  { id: 'jpg', label: 'JPEG (.jpg)', mime: 'image/jpeg', ext: 'jpg', description: 'Compact photo-ready raster' },
  { id: 'webp', label: 'WebP (.webp)', mime: 'image/webp', ext: 'webp', description: 'Modern high-efficiency web image' },
  { id: 'svg', label: 'SVG (.svg)', mime: 'image/svg+xml', ext: 'svg', description: 'Scalable vector wrapper' },
  { id: 'bmp', label: 'BMP (.bmp)', mime: 'image/bmp', ext: 'bmp', description: 'Uncompressed bitmap for legacy printers' },
  { id: 'ico', label: 'ICO (.ico)', mime: 'image/x-icon', ext: 'ico', description: '256×256 icon format' },
];

export const ELEMENT_LABELS = {
  logo: 'Organization Logo',
  orgName: 'Organization Name',
  orgTagline: 'Tagline / Subtitle',
  photo: 'Profile Photo',
  fullName: 'Full Name',
  role: 'Role / Designation',
  idNumber: 'ID Number Badge',
  department: 'Department',
  detailsGrid: 'Contact & Meta Fields',
  customFields: 'Custom Fields',
  qrCode: 'QR Code',
  barcode: '1D Barcode',
  signature: 'Authorized Signature',
  backBadge: 'Back Header Badge',
  backNotes: 'Back Return Notes',
  backMeta: 'Back Dates & Emergency',
};

const BASE_TEXT_STYLE = {
  fontWeight: 700,
  fontStyle: 'normal',
  textTransform: 'none',
  letterSpacing: 0,
  opacity: 1,
  rotation: 0,
  locked: false,
  bgColor: 'transparent',
  bgOpacity: 1,
  borderColor: '#cbd5e1',
  borderWidth: 0,
  borderRadius: 4,
  padding: 0,
  shadow: 'none',
  fontFamily: '',
};

export const DEFAULT_ELEMENTS = {
  logo: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Organization Logo',
    visible: true,
    x: 6,
    y: 4,
    width: 17,
    height: null,
    fontSize: 12,
    color: '#ffffff',
    align: 'left',
    side: 'front',
    zIndex: 12,
    bgColor: '#ffffff',
    fit: 'contain',
    borderRadius: 6,
  },
  orgName: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Organization Name',
    visible: true,
    x: 25,
    y: 4.5,
    width: 70,
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: 0.4,
    color: '#ffffff',
    align: 'left',
    side: 'front',
    zIndex: 12,
  },
  orgTagline: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Tagline / Subtitle',
    visible: true,
    x: 25,
    y: 11.5,
    width: 70,
    fontSize: 8.5,
    fontWeight: 600,
    letterSpacing: 0.6,
    color: '#dbeafe',
    align: 'left',
    side: 'front',
    zIndex: 12,
  },
  photo: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Profile Photo',
    visible: true,
    x: 31,
    y: 21,
    width: 38,
    height: null,
    fontSize: 12,
    color: '#1e293b',
    align: 'center',
    shape: 'rounded',
    borderColor: '#ffffff',
    borderWidth: 3,
    side: 'front',
    zIndex: 14,
    shadow: 'sm',
  },
  fullName: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Full Name',
    visible: true,
    x: 7,
    y: 49.5,
    width: 86,
    fontSize: 16,
    fontWeight: 800,
    color: '#0f172a',
    align: 'center',
    side: 'front',
    zIndex: 15,
  },
  role: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Role / Designation',
    visible: true,
    x: 8,
    y: 56.5,
    width: 84,
    fontSize: 10.5,
    fontWeight: 700,
    color: '#2563eb',
    align: 'center',
    side: 'front',
    zIndex: 15,
  },
  idNumber: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'ID Number Badge',
    visible: true,
    x: 18,
    y: 62.5,
    width: 64,
    fontSize: 10,
    fontWeight: 700,
    color: '#0f172a',
    align: 'center',
    side: 'front',
    zIndex: 15,
  },
  department: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Department',
    visible: true,
    x: 8,
    y: 69,
    width: 84,
    fontSize: 9.5,
    fontWeight: 600,
    color: '#475569',
    align: 'center',
    side: 'front',
    zIndex: 15,
  },
  detailsGrid: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Contact & Meta Fields',
    visible: true,
    x: 6,
    y: 74.5,
    width: 60,
    fontSize: 8,
    fontWeight: 500,
    color: '#334155',
    align: 'left',
    side: 'front',
    zIndex: 13,
  },
  customFields: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Custom Fields',
    visible: true,
    x: 6,
    y: 90,
    width: 60,
    fontSize: 8,
    fontWeight: 500,
    color: '#334155',
    align: 'left',
    side: 'front',
    zIndex: 13,
  },
  qrCode: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'QR Code',
    visible: true,
    x: 69,
    y: 74,
    width: 25,
    fontSize: 9,
    color: '#0f172a',
    align: 'center',
    side: 'front',
    zIndex: 16,
    bgColor: '#ffffff',
    borderRadius: 6,
  },
  barcode: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: '1D Barcode',
    visible: false,
    x: 12,
    y: 68,
    width: 76,
    height: 12,
    fontSize: 8,
    fontWeight: 600,
    color: '#0f172a',
    align: 'center',
    side: 'back',
    zIndex: 14,
    bgColor: '#ffffff',
    padding: 3,
    borderRadius: 4,
  },
  signature: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Authorized Signature',
    visible: true,
    x: 8,
    y: 82,
    width: 38,
    fontSize: 8.5,
    fontWeight: 600,
    color: '#475569',
    align: 'left',
    side: 'back',
    zIndex: 14,
  },
  backBadge: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Back Header Badge',
    visible: true,
    x: 8,
    y: 16,
    width: 84,
    fontSize: 9.5,
    fontWeight: 800,
    color: '#0f172a',
    align: 'left',
    side: 'back',
    zIndex: 13,
  },
  backNotes: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Back Return Notes',
    visible: true,
    x: 8,
    y: 25,
    width: 84,
    fontSize: 8.5,
    fontWeight: 400,
    color: '#334155',
    align: 'left',
    side: 'back',
    zIndex: 13,
  },
  backMeta: {
    ...BASE_TEXT_STYLE,
    kind: 'builtin',
    label: 'Back Dates & Emergency',
    visible: true,
    x: 8,
    y: 42,
    width: 84,
    fontSize: 8.5,
    fontWeight: 500,
    color: '#1e293b',
    align: 'left',
    side: 'back',
    zIndex: 13,
    bgColor: '#e2e8f0',
    bgOpacity: 0.5,
    padding: 6,
    borderRadius: 8,
  },
};

export function createLandscapeElements(baseOverrides = {}) {
  const els = structuredClone(DEFAULT_ELEMENTS);
  Object.assign(els.logo, { x: 4, y: 4, width: 11 });
  Object.assign(els.orgName, { x: 17, y: 4.5, width: 76, fontSize: 12.5 });
  Object.assign(els.orgTagline, { x: 17, y: 12, width: 76, fontSize: 8.5 });
  Object.assign(els.photo, { x: 5, y: 27, width: 24 });
  Object.assign(els.fullName, { x: 32, y: 26, width: 45, align: 'left', fontSize: 15 });
  Object.assign(els.role, { x: 32, y: 36, width: 45, align: 'left', fontSize: 10 });
  Object.assign(els.idNumber, { x: 32, y: 45, width: 35, align: 'left', fontSize: 9.5 });
  Object.assign(els.department, { x: 32, y: 55, width: 44, align: 'left', fontSize: 9 });
  Object.assign(els.detailsGrid, { x: 32, y: 64, width: 44, align: 'left', fontSize: 7.8 });
  Object.assign(els.customFields, { x: 32, y: 86, width: 44, align: 'left', fontSize: 7.8 });
  Object.assign(els.qrCode, { x: 77, y: 47, width: 19 });
  Object.assign(els.backBadge, { x: 6, y: 22, width: 88, fontSize: 9 });
  Object.assign(els.backNotes, { x: 6, y: 32, width: 88, fontSize: 8 });
  Object.assign(els.backMeta, { x: 6, y: 48, width: 58, fontSize: 8 });
  Object.assign(els.signature, { x: 66, y: 68, width: 28, align: 'center' });
  Object.assign(els.barcode, { x: 6, y: 78, width: 56, height: 14 });

  Object.entries(baseOverrides).forEach(([k, v]) => {
    els[k] = { ...(els[k] || {}), ...v };
  });
  return els;
}

export function createDefaultDesign(overrides = {}) {
  return {
    presetId: 'corporate-modern',
    name: 'Corporate Modern',
    format: 'cr80-portrait',
    orientation: 'portrait',
    widthMm: 54,
    heightMm: 85.6,
    borderRadius: 14,
    layoutMode: 'freeform', // 'freeform' | 'structured'
    headerStyle: 'curve', // 'banner' | 'curve' | 'minimal' | 'stripe'
    headerHeight: 19, // % height of decorative header in freeform mode
    showHeaderShape: true,
    showBottomBar: true,
    showBackMagstripe: true,
    showLanyardHole: false,
    watermarkText: '',
    watermarkOpacity: 0.07,
    snapToGrid: true,
    gridSize: 2,
    backgroundType: 'solid', // 'solid' | 'gradient' | 'image'
    backgroundColor: '#ffffff',
    gradientStart: '#f8fafc',
    gradientEnd: '#e2e8f0',
    gradientAngle: 145,
    backgroundImage: '',
    pattern: 'dots', // 'none' | 'dots' | 'grid' | 'waves' | 'diagonal'
    primaryColor: '#1d4ed8',
    secondaryColor: '#0f172a',
    accentColor: '#38bdf8',
    textColor: '#0f172a',
    mutedTextColor: '#475569',
    fontFamily: FONT_FAMILIES[0].id,
    showBackSide: true,
    backBackgroundColor: '#f8fafc',
    backTextColor: '#0f172a',
    qrForeground: '#0f172a',
    qrBackground: '#ffffff',
    elements: structuredClone(DEFAULT_ELEMENTS),
    ...overrides,
  };
}

export const DESIGN_PRESETS = [
  createDefaultDesign(),
  createDefaultDesign({
    presetId: 'executive-dark',
    name: 'Executive Obsidian',
    headerStyle: 'stripe',
    backgroundType: 'gradient',
    gradientStart: '#0f172a',
    gradientEnd: '#1e293b',
    gradientAngle: 160,
    primaryColor: '#020617',
    secondaryColor: '#f59e0b',
    accentColor: '#f59e0b',
    textColor: '#f8fafc',
    mutedTextColor: '#cbd5e1',
    backBackgroundColor: '#0f172a',
    backTextColor: '#f8fafc',
    pattern: 'grid',
    elements: {
      ...structuredClone(DEFAULT_ELEMENTS),
      fullName: { ...DEFAULT_ELEMENTS.fullName, color: '#ffffff' },
      role: { ...DEFAULT_ELEMENTS.role, color: '#fbbf24' },
      idNumber: { ...DEFAULT_ELEMENTS.idNumber, color: '#f8fafc' },
      department: { ...DEFAULT_ELEMENTS.department, color: '#cbd5e1' },
      detailsGrid: { ...DEFAULT_ELEMENTS.detailsGrid, color: '#e2e8f0' },
      customFields: { ...DEFAULT_ELEMENTS.customFields, color: '#e2e8f0' },
      photo: { ...DEFAULT_ELEMENTS.photo, shape: 'circle', borderColor: '#f59e0b', borderWidth: 3 },
      backBadge: { ...DEFAULT_ELEMENTS.backBadge, color: '#fbbf24' },
      backNotes: { ...DEFAULT_ELEMENTS.backNotes, color: '#cbd5e1' },
      backMeta: { ...DEFAULT_ELEMENTS.backMeta, color: '#f8fafc', bgColor: '#1e293b', bgOpacity: 0.85 },
      signature: { ...DEFAULT_ELEMENTS.signature, color: '#cbd5e1' },
      barcode: { ...DEFAULT_ELEMENTS.barcode, visible: true },
    },
  }),
  createDefaultDesign({
    presetId: 'campus-landscape',
    name: 'Campus / Student Landscape',
    format: 'cr80-landscape',
    orientation: 'landscape',
    widthMm: 85.6,
    heightMm: 54,
    headerStyle: 'banner',
    headerHeight: 22,
    primaryColor: '#0f766e',
    secondaryColor: '#134e4a',
    accentColor: '#2dd4bf',
    pattern: 'waves',
    elements: createLandscapeElements({
      photo: { shape: 'rounded', borderColor: '#0f766e', borderWidth: 2 },
      role: { color: '#0f766e' },
    }),
  }),
  createDefaultDesign({
    presetId: 'event-vip',
    name: 'Event & Conference Pass',
    format: 'event-portrait',
    widthMm: 76,
    heightMm: 102,
    headerStyle: 'banner',
    showLanyardHole: true,
    backgroundType: 'gradient',
    gradientStart: '#ffffff',
    gradientEnd: '#fdf4ff',
    primaryColor: '#7c3aed',
    secondaryColor: '#4c1d95',
    accentColor: '#ec4899',
    pattern: 'diagonal',
    elements: {
      ...structuredClone(DEFAULT_ELEMENTS),
      role: { ...DEFAULT_ELEMENTS.role, color: '#7c3aed' },
      photo: { ...DEFAULT_ELEMENTS.photo, shape: 'circle', borderColor: '#7c3aed', borderWidth: 4 },
    },
  }),
  createDefaultDesign({
    presetId: 'healthcare-clean',
    name: 'Medical & Healthcare',
    headerStyle: 'minimal',
    primaryColor: '#dc2626',
    secondaryColor: '#991b1b',
    accentColor: '#ef4444',
    pattern: 'none',
    elements: {
      ...structuredClone(DEFAULT_ELEMENTS),
      role: { ...DEFAULT_ELEMENTS.role, color: '#dc2626' },
      photo: { ...DEFAULT_ELEMENTS.photo, shape: 'square', borderColor: '#dc2626', borderWidth: 2 },
    },
  }),
  createDefaultDesign({
    presetId: 'student-campus',
    name: 'Student Campus ID',
    headerStyle: 'curve',
    primaryColor: '#1e3a8a',
    secondaryColor: '#172554',
    accentColor: '#f59e0b',
    pattern: 'dots',
    elements: {
      ...structuredClone(DEFAULT_ELEMENTS),
      role: { ...DEFAULT_ELEMENTS.role, color: '#1e3a8a' },
      photo: { ...DEFAULT_ELEMENTS.photo, shape: 'rounded', borderColor: '#f59e0b', borderWidth: 3 },
    },
  }),
];

/**
 * Ensures older saved templates or snapshots merge smoothly with newly added schema fields.
 */
export function normalizeDesign(raw = {}) {
  const base = createDefaultDesign();
  const mergedElements = {};

  Object.keys(base.elements).forEach((key) => {
    mergedElements[key] = {
      ...base.elements[key],
      ...(raw.elements?.[key] || {}),
    };
  });

  // Preserve custom user-added modules
  Object.keys(raw.elements || {}).forEach((key) => {
    if (!mergedElements[key]) {
      mergedElements[key] = {
        ...BASE_TEXT_STYLE,
        ...raw.elements[key],
      };
    }
  });

  return {
    ...base,
    ...raw,
    elements: mergedElements,
  };
}

/**
 * Creates a brand-new draggable/customizable module that users can place anywhere on Front or Back.
 */
export function createCustomElement(kind, side = 'front', existingElements = {}) {
  const id = `mod_${kind}_${Date.now().toString(36)}`;
  const maxZ = Object.values(existingElements).reduce((max, el) => Math.max(max, el?.zIndex || 10), 15);

  const common = {
    ...BASE_TEXT_STYLE,
    visible: true,
    side,
    zIndex: maxZ + 1,
    x: 20,
    y: 42,
    width: 60,
  };

  switch (kind) {
    case 'badge':
      return {
        id,
        config: {
          ...common,
          kind: 'badge',
          label: 'Pill Badge',
          text: 'VERIFIED 2026',
          x: 28,
          y: 38,
          width: 44,
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          color: '#ffffff',
          bgColor: '#2563eb',
          bgOpacity: 1,
          borderRadius: 999,
          padding: 4,
          align: 'center',
          shadow: 'sm',
        },
      };

    case 'barcode':
      return {
        id,
        config: {
          ...common,
          kind: 'barcode',
          label: '1D Barcode',
          x: 14,
          y: 74,
          width: 72,
          height: 12,
          fontSize: 8,
          color: '#0f172a',
          bgColor: '#ffffff',
          bgOpacity: 1,
          padding: 3,
          borderRadius: 4,
          align: 'center',
        },
      };

    case 'divider':
      return {
        id,
        config: {
          ...common,
          kind: 'divider',
          label: 'Accent Bar / Divider',
          x: 15,
          y: 50,
          width: 70,
          height: 1.8,
          color: '#2563eb',
          bgColor: '#2563eb',
          bgOpacity: 1,
          borderRadius: 999,
        },
      };

    case 'image':
      return {
        id,
        config: {
          ...common,
          kind: 'image',
          label: 'Custom Stamp / Image',
          src: '',
          fit: 'contain',
          x: 62,
          y: 54,
          width: 24,
          height: 16,
          borderRadius: 6,
        },
      };

    case 'qrExtra':
      return {
        id,
        config: {
          ...common,
          kind: 'qrExtra',
          label: 'Extra QR Code',
          x: 68,
          y: 70,
          width: 22,
          bgColor: '#ffffff',
          borderRadius: 6,
        },
      };

    case 'customText':
    default:
      return {
        id,
        config: {
          ...common,
          kind: 'customText',
          label: 'Custom Text',
          text: 'Valid: {{expiryDate}}',
          x: 15,
          y: 44,
          width: 70,
          fontSize: 10,
          fontWeight: 700,
          color: '#0f172a',
          align: 'center',
        },
      };
  }
}

export function getElementDisplayName(key, cfg) {
  return cfg?.label || ELEMENT_LABELS[key] || key;
}

export function interpolateTokens(template, card = {}) {
  return String(template || '').replace(/\{\{(\w+)\}\}/g, (_, k) => String(card[k] ?? ''));
}

export function reflowElementsForOrientation(elements = {}, toOrientation = 'landscape') {
  const targetMap = toOrientation === 'landscape' ? createLandscapeElements() : structuredClone(DEFAULT_ELEMENTS);
  const next = {};
  Object.keys(elements).forEach((key) => {
    const existing = elements[key] || {};
    const template = targetMap[key];
    if (template) {
      next[key] = {
        ...existing,
        x: template.x,
        y: template.y,
        width: template.width,
        align: template.align,
        fontSize: template.fontSize,
      };
    } else {
      next[key] = {
        ...existing,
        x: Math.min(80, Math.max(2, existing.x ?? 15)),
        y: Math.min(85, Math.max(2, existing.y ?? 25)),
      };
    }
  });
  return next;
}

export function createDefaultCardData(overrides = {}) {
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const profileType = overrides.profileType || 'student';
  const isStudent = profileType === 'student';

  return {
    id: '',
    profileType,
    fullName: isStudent ? 'Ananya Verma' : 'Aarav Sharma',
    role: isStudent ? 'B.Tech Computer Science' : 'Senior Product Engineer',
    department: isStudent ? 'School of Engineering' : 'Engineering & Innovation',
    idNumber: isStudent ? `STU-2026-${randomCode}` : `EMP-2026-${randomCode}`,
    rollNumber: isStudent ? `CS-${randomCode}` : '',
    course: isStudent ? 'B.Tech (CSE)' : '',
    semester: isStudent ? 'Sem IV' : '',
    section: isStudent ? 'Sec A' : '',
    academicYear: isStudent ? '2026–2030' : '',
    dob: isStudent ? '2005-08-14' : '',
    guardianPhone: isStudent ? '+91 98100 54321' : '',
    email: isStudent ? 'ananya.verma@campus.edu' : 'aarav.sharma@novacorp.io',
    phone: '+91 98765 43210',
    bloodGroup: 'O+',
    issueDate: '2026-07-01',
    expiryDate: isStudent ? '2030-06-30' : '2028-12-31',
    address: 'Bengaluru, India',
    orgName: isStudent ? 'HORIZON INSTITUTE OF TECH' : 'NOVACORP SYSTEMS',
    orgTagline: isStudent ? 'STUDENT IDENTITY CARD' : 'OFFICIAL IDENTITY PASS',
    photo: '',
    photoZoom: 100,
    photoOffsetY: 50,
    logo: '',
    logoFit: 'contain',
    logoBg: '#ffffff',
    signature: '',
    qrMode: 'template', // 'template' | 'vcard' | 'json' | 'verify_url' | 'custom'
    qrCustomText: '',
    qrTemplate: 'ID:{{idNumber}} | {{fullName}} | {{role}} | {{orgName}}',
    backNotes: 'If found, please return to the issuing office / campus security desk or scan the QR code for verification.',
    backEmergencyContact: 'Campus / Security Desk: +91 80 4000 9000',
    customFields: [
      { key: isStudent ? 'hostel' : 'access_level', label: isStudent ? 'Campus Zone' : 'Access', value: isStudent ? 'Block B / Library' : 'Zone A-C' },
    ],
    selected: true,
    ...overrides,
  };
}
