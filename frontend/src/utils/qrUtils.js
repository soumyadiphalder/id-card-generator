import QRCode from 'qrcode';

export function buildQrPayload(card) {
  const mode = card.qrMode || 'template';

  if (mode === 'custom') {
    return card.qrCustomText || card.idNumber || 'ID-CARD';
  }

  if (mode === 'verify_url') {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/api/verify/${encodeURIComponent(card.idNumber || card.id || 'unknown')}`;
  }

  if (mode === 'json') {
    return JSON.stringify({
      id: card.idNumber,
      name: card.fullName,
      role: card.role,
      dept: card.department,
      org: card.orgName,
      validUntil: card.expiryDate,
    });
  }

  if (mode === 'vcard') {
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${card.fullName || ''}`,
      `ORG:${card.orgName || ''}`,
      `TITLE:${card.role || ''}`,
      `TEL:${card.phone || ''}`,
      `EMAIL:${card.email || ''}`,
      `NOTE:ID ${card.idNumber || ''}`,
      'END:VCARD',
    ].join('\n');
  }

  const tpl = card.qrTemplate || 'ID:{{idNumber}} | {{fullName}} | {{role}} | {{orgName}}';
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, key) => String(card[key] ?? ''));
}

export async function generateQrDataUrl(text, options = {}) {
  const safeText = (text || 'ID-CARD').trim() || 'ID-CARD';
  return QRCode.toDataURL(safeText, {
    width: options.width || 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: options.dark || '#0f172a',
      light: options.light || '#ffffff',
    },
  });
}
