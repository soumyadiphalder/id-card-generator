import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User, ShieldCheck, Lock, RotateCw, Image as ImageIcon } from 'lucide-react';
import { buildQrPayload, generateQrDataUrl } from '../utils/qrUtils.js';
import { encodeCode128B } from '../utils/barcodeUtils.js';
import { getElementDisplayName, interpolateTokens } from '../config/cardSchema.js';

const MM_TO_PX = 4.4;

function getPatternClass(pattern) {
  switch (pattern) {
    case 'dots':
      return 'id-pattern-dots';
    case 'grid':
      return 'id-pattern-grid';
    case 'waves':
      return 'id-pattern-waves';
    case 'diagonal':
      return 'id-pattern-diagonal';
    default:
      return '';
  }
}

function hexToRgba(hex, alpha = 1) {
  if (!hex || hex === 'transparent') return 'transparent';
  if (hex.startsWith('rgb') || hex.startsWith('rgba')) return hex;
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function getShadowCss(shadow) {
  if (shadow === 'sm') return '0 2px 6px rgba(15, 23, 42, 0.16)';
  if (shadow === 'md') return '0 6px 16px rgba(15, 23, 42, 0.24)';
  return 'none';
}

const INLINE_EDITABLE_KEYS = new Set([
  'orgName',
  'orgTagline',
  'fullName',
  'role',
  'idNumber',
  'department',
  'backNotes',
]);

export default function CardCanvas({
  card,
  design,
  side = 'front',
  scale = 1,
  interactive = false,
  hideOverlays = false,
  showGrid = false,
  selectedElement = null,
  onSelectElement = null,
  onMoveElement = null,
  onCommitHistory = null,
  onQuickEditCard = null,
  onAutoSwitchFreeform = null,
  cardRef = null,
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [activeAction, setActiveAction] = useState(null); // { key, mode: 'drag'|'resize-e'|'resize-w'|'resize-se'|'rotate', value? }
  const [guides, setGuides] = useState({ v: null, h: null });
  const [editingKey, setEditingKey] = useState(null);
  const [editingDraft, setEditingDraft] = useState('');

  const localSurfaceRef = useRef(null);
  const itemRefs = useRef({});

  const setCombinedRef = (node) => {
    localSurfaceRef.current = node;
    if (typeof cardRef === 'function') {
      cardRef(node);
    } else if (cardRef && typeof cardRef === 'object') {
      cardRef.current = node;
    }
  };

  const widthPx = Math.round((design.widthMm || 54) * MM_TO_PX * scale);
  const heightPx = Math.round((design.heightMm || 85.6) * MM_TO_PX * scale);
  const elements = design.elements || {};
  const showInteractiveUI = interactive && !hideOverlays;

  useEffect(() => {
    let active = true;
    const payload = buildQrPayload(card);
    generateQrDataUrl(payload, {
      dark: design.qrForeground || '#0f172a',
      light: design.qrBackground || '#ffffff',
      width: 240,
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [
    card.idNumber,
    card.fullName,
    card.role,
    card.department,
    card.orgName,
    card.email,
    card.phone,
    card.expiryDate,
    card.qrMode,
    card.qrCustomText,
    card.qrTemplate,
    design.qrForeground,
    design.qrBackground,
  ]);

  const barcodeEncoded = useMemo(
    () => encodeCode128B(card.idNumber || card.rollNumber || 'ID-0001'),
    [card.idNumber, card.rollNumber]
  );

  const cardBackground = (() => {
    if (side === 'back') {
      return { background: design.backBackgroundColor || '#f8fafc' };
    }
    if (design.backgroundType === 'gradient') {
      return {
        background: `linear-gradient(${design.gradientAngle ?? 145}deg, ${design.gradientStart || '#ffffff'}, ${design.gradientEnd || '#e2e8f0'})`,
      };
    }
    if (design.backgroundType === 'image' && design.backgroundImage) {
      return {
        backgroundImage: `url(${design.backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }
    return { background: design.backgroundColor || '#ffffff' };
  })();

  const isVisibleOnSide = (key) => {
    const cfg = elements[key];
    if (!cfg || !cfg.visible) return false;
    return (cfg.side || 'front') === side;
  };

  // Compute snap targets from card center, margins, and sibling visible elements on the same side
  const collectSnapTargets = (excludeKey, surfaceRect) => {
    const vTargets = [6, 50, 94];
    const hTargets = [5, 50, 95];

    Object.keys(elements).forEach((k) => {
      if (k === excludeKey || !isVisibleOnSide(k)) return;
      const cfg = elements[k] || {};
      const x = cfg.x ?? 10;
      const y = cfg.y ?? 10;
      const w = cfg.width ?? 40;
      let h = cfg.height ?? 10;
      const dom = itemRefs.current[k];
      if (dom && surfaceRect.height > 0) {
        h = (dom.getBoundingClientRect().height / surfaceRect.height) * 100;
      }
      vTargets.push(x, x + w / 2, x + w);
      hTargets.push(y, y + h / 2, y + h);
    });

    return { vTargets, hTargets };
  };

  const handlePointerDown = (e, key) => {
    if (!interactive || editingKey === key) return;
    e.stopPropagation();
    if (onSelectElement) onSelectElement(key);

    const cfg = elements[key] || {};
    if (cfg.locked) return;

    if (design.layoutMode !== 'freeform') {
      // Allow dragging straight from structured mode by auto-switching if pointer moves > 5px
      if (!onAutoSwitchFreeform) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const checkDrag = (moveEvt) => {
        if (Math.hypot(moveEvt.clientX - startX, moveEvt.clientY - startY) > 5) {
          window.removeEventListener('pointermove', checkDrag);
          window.removeEventListener('pointerup', cancelCheck);
          onAutoSwitchFreeform();
        }
      };
      const cancelCheck = () => {
        window.removeEventListener('pointermove', checkDrag);
        window.removeEventListener('pointerup', cancelCheck);
      };
      window.addEventListener('pointermove', checkDrag);
      window.addEventListener('pointerup', cancelCheck);
      return;
    }

    if (!onMoveElement) return;
    const container = localSurfaceRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = cfg.x ?? 10;
    const origY = cfg.y ?? 10;
    const origW = cfg.width ?? 40;
    const selfEl = itemRefs.current[key];
    const selfH = selfEl && rect.height > 0
      ? (selfEl.getBoundingClientRect().height / rect.height) * 100
      : (cfg.height ?? 10);

    const { vTargets, hTargets } = collectSnapTargets(key, rect);
    let moved = false;

    setActiveAction({ key, mode: 'drag' });

    const onMove = (moveEvt) => {
      const dxPct = ((moveEvt.clientX - startX) / rect.width) * 100;
      const dyPct = ((moveEvt.clientY - startY) / rect.height) * 100;
      if (Math.abs(dxPct) > 0.15 || Math.abs(dyPct) > 0.15) {
        moved = true;
      }

      let nextX = Math.max(-5, Math.min(96, origX + dxPct));
      let nextY = Math.max(-3, Math.min(96, origY + dyPct));

      let activeV = null;
      let activeH = null;
      const snapEnabled = design.snapToGrid !== false && !moveEvt.altKey;

      if (snapEnabled) {
        const threshold = 1.35;
        // Snap left, center, or right edge to targets
        let bestVDiff = threshold;
        vTargets.forEach((target) => {
          const dLeft = Math.abs(nextX - target);
          const dCenter = Math.abs(nextX + origW / 2 - target);
          const dRight = Math.abs(nextX + origW - target);
          if (dLeft < bestVDiff) {
            bestVDiff = dLeft;
            nextX = target;
            activeV = target;
          }
          if (dCenter < bestVDiff) {
            bestVDiff = dCenter;
            nextX = target - origW / 2;
            activeV = target;
          }
          if (dRight < bestVDiff) {
            bestVDiff = dRight;
            nextX = target - origW;
            activeV = target;
          }
        });

        let bestHDiff = threshold;
        hTargets.forEach((target) => {
          const dTop = Math.abs(nextY - target);
          const dMid = Math.abs(nextY + selfH / 2 - target);
          const dBottom = Math.abs(nextY + selfH - target);
          if (dTop < bestHDiff) {
            bestHDiff = dTop;
            nextY = target;
            activeH = target;
          }
          if (dMid < bestHDiff) {
            bestHDiff = dMid;
            nextY = target - selfH / 2;
            activeH = target;
          }
          if (dBottom < bestHDiff) {
            bestHDiff = dBottom;
            nextY = target - selfH;
            activeH = target;
          }
        });
      }

      setGuides({ v: activeV, h: activeH });
      onMoveElement(
        key,
        {
          x: Math.round(nextX * 10) / 10,
          y: Math.round(nextY * 10) / 10,
        },
        { recordHistory: false }
      );
    };

    const onUp = () => {
      setActiveAction(null);
      setGuides({ v: null, h: null });
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved && onCommitHistory) {
        onCommitHistory();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleResizeDown = (e, key, edge) => {
    e.stopPropagation();
    e.preventDefault();
    const cfg = elements[key] || {};
    if (cfg.locked || !onMoveElement) return;
    const container = localSurfaceRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = cfg.x ?? 10;
    const origW = cfg.width ?? 40;
    const origH = cfg.height ?? 14;
    const origFont = cfg.fontSize ?? 12;
    let changed = false;

    setActiveAction({ key, mode: `resize-${edge}` });

    const onMove = (moveEvt) => {
      changed = true;
      const dxPct = ((moveEvt.clientX - startX) / rect.width) * 100;
      const dyPct = ((moveEvt.clientY - startY) / rect.height) * 100;
      const patch = {};

      if (edge === 'e') {
        patch.width = Math.max(8, Math.min(98, Math.round((origW + dxPct) * 10) / 10));
      } else if (edge === 'w') {
        const clampedDx = Math.min(origW - 8, Math.max(-origX, dxPct));
        patch.x = Math.round((origX + clampedDx) * 10) / 10;
        patch.width = Math.max(8, Math.min(98, Math.round((origW - clampedDx) * 10) / 10));
      } else if (edge === 'se') {
        const nextW = Math.max(8, Math.min(98, Math.round((origW + dxPct) * 10) / 10));
        patch.width = nextW;
        if (cfg.kind === 'barcode' || cfg.kind === 'divider' || cfg.kind === 'image' || key === 'barcode') {
          patch.height = Math.max(1, Math.min(80, Math.round((origH + dyPct) * 10) / 10));
        } else if (key !== 'photo' && key !== 'qrCode' && key !== 'logo' && cfg.kind !== 'qrExtra') {
          // Proportional font scaling when dragging SE corner on text modules
          const ratio = nextW / Math.max(10, origW);
          patch.fontSize = Math.max(6, Math.min(36, Math.round(origFont * ratio * 10) / 10));
        }
      }

      onMoveElement(key, patch, { recordHistory: false });
    };

    const onUp = () => {
      setActiveAction(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (changed && onCommitHistory) {
        onCommitHistory();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleRotateDown = (e, key) => {
    e.stopPropagation();
    e.preventDefault();
    const cfg = elements[key] || {};
    if (cfg.locked || !onMoveElement) return;
    const itemEl = itemRefs.current[key];
    if (!itemEl) return;

    const itemRect = itemEl.getBoundingClientRect();
    const cx = itemRect.left + itemRect.width / 2;
    const cy = itemRect.top + itemRect.height / 2;
    let changed = false;

    setActiveAction({ key, mode: 'rotate', value: cfg.rotation || 0 });

    const onMove = (moveEvt) => {
      changed = true;
      const rad = Math.atan2(moveEvt.clientY - cy, moveEvt.clientX - cx);
      let deg = Math.round((rad * 180) / Math.PI + 90);
      if (deg > 180) deg -= 360;
      if (deg < -180) deg += 360;

      if (!moveEvt.altKey) {
        const snaps = [0, 45, 90, 135, 180, -45, -90, -135, -180];
        for (const s of snaps) {
          if (Math.abs(deg - s) <= 4) {
            deg = s;
            break;
          }
        }
      }

      setActiveAction({ key, mode: 'rotate', value: deg });
      onMoveElement(key, { rotation: deg }, { recordHistory: false });
    };

    const onUp = () => {
      setActiveAction(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (changed && onCommitHistory) {
        onCommitHistory();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startInlineEdit = (e, key) => {
    if (!showInteractiveUI) return;
    const cfg = elements[key] || {};
    if (cfg.locked) return;

    if (cfg.kind === 'customText' || cfg.kind === 'badge') {
      e.stopPropagation();
      setEditingKey(key);
      setEditingDraft(cfg.text || '');
      return;
    }

    if (INLINE_EDITABLE_KEYS.has(key) && onQuickEditCard) {
      e.stopPropagation();
      setEditingKey(key);
      setEditingDraft(String(card[key] || ''));
    }
  };

  const commitInlineEdit = () => {
    if (!editingKey) return;
    const cfg = elements[editingKey] || {};
    if ((cfg.kind === 'customText' || cfg.kind === 'badge') && onMoveElement) {
      onMoveElement(editingKey, { text: editingDraft }, { recordHistory: true });
    } else if (INLINE_EDITABLE_KEYS.has(editingKey) && onQuickEditCard) {
      onQuickEditCard(editingKey, editingDraft);
    }
    setEditingKey(null);
  };

  const getBoxStyle = (cfg) => {
    const style = {
      opacity: cfg.opacity ?? 1,
    };
    if (cfg.fontFamily) style.fontFamily = cfg.fontFamily;
    return style;
  };

  const renderElementContent = (key) => {
    const cfg = elements[key] || {};
    const fs = (cfg.fontSize || 12) * scale;
    const color = cfg.color || (side === 'back' ? design.backTextColor : design.textColor);
    const align = cfg.align || 'center';

    const commonTextStyle = {
      fontSize: `${fs}px`,
      color,
      textAlign: align,
      fontWeight: cfg.fontWeight,
      fontStyle: cfg.fontStyle,
      textTransform: cfg.textTransform,
      letterSpacing: cfg.letterSpacing ? `${cfg.letterSpacing * scale}px` : undefined,
      fontFamily: cfg.fontFamily || undefined,
      backgroundColor: cfg.bgColor && cfg.bgColor !== 'transparent'
        ? hexToRgba(cfg.bgColor, cfg.bgOpacity ?? 1)
        : undefined,
      padding: cfg.padding ? `${cfg.padding * scale}px` : undefined,
      borderRadius: cfg.borderRadius ? `${cfg.borderRadius * scale}px` : undefined,
      border: cfg.borderWidth > 0 ? `${cfg.borderWidth * scale}px solid ${cfg.borderColor || '#cbd5e1'}` : undefined,
    };

    if (editingKey === key) {
      return (
        <input
          type="text"
          className="id-inline-edit-input"
          autoFocus
          value={editingDraft}
          onChange={(e) => setEditingDraft(e.target.value)}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') commitInlineEdit();
            if (e.key === 'Escape') setEditingKey(null);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          style={{ fontSize: `${Math.max(10, fs)}px`, textAlign: align }}
        />
      );
    }

    // Custom dynamic module types
    if (cfg.kind === 'customText' || cfg.kind === 'badge') {
      const resolved = interpolateTokens(cfg.text || 'Custom Text', card);
      return (
        <div
          className={`id-el-text ${cfg.kind === 'badge' ? 'id-el-custom-badge' : ''}`}
          style={{
            ...commonTextStyle,
            boxShadow: getShadowCss(cfg.shadow),
          }}
        >
          {resolved}
        </div>
      );
    }

    if (cfg.kind === 'divider') {
      const hPx = Math.max(2, Math.round(((cfg.height ?? 1.8) / 100) * heightPx));
      return (
        <div
          className="id-el-divider"
          style={{
            height: `${hPx}px`,
            backgroundColor: hexToRgba(cfg.bgColor && cfg.bgColor !== 'transparent' ? cfg.bgColor : cfg.color || design.primaryColor, cfg.bgOpacity ?? 1),
            borderRadius: `${(cfg.borderRadius ?? 999) * scale}px`,
            boxShadow: getShadowCss(cfg.shadow),
          }}
        />
      );
    }

    if (cfg.kind === 'image') {
      const hPx = Math.max(18, Math.round(((cfg.height ?? 16) / 100) * heightPx));
      return (
        <div
          className="id-el-custom-img-box"
          style={{
            height: `${hPx}px`,
            borderRadius: `${(cfg.borderRadius ?? 6) * scale}px`,
            border: cfg.borderWidth > 0 ? `${cfg.borderWidth * scale}px solid ${cfg.borderColor || '#cbd5e1'}` : undefined,
            backgroundColor: cfg.bgColor && cfg.bgColor !== 'transparent' ? hexToRgba(cfg.bgColor, cfg.bgOpacity ?? 1) : 'transparent',
          }}
        >
          {cfg.src ? (
            <img src={cfg.src} alt={cfg.label || 'Asset'} style={{ objectFit: cfg.fit || 'contain' }} />
          ) : (
            <div className="id-el-img-placeholder" style={{ fontSize: `${Math.max(9, 10 * scale)}px` }}>
              <ImageIcon size={Math.round(14 * scale)} />
              <span>Upload Stamp</span>
            </div>
          )}
        </div>
      );
    }

    if (cfg.kind === 'barcode' || key === 'barcode') {
      const hPx = Math.max(18, Math.round(((cfg.height ?? 12) / 100) * heightPx));
      return (
        <div
          className="id-el-barcode-box"
          style={{
            backgroundColor: hexToRgba(cfg.bgColor && cfg.bgColor !== 'transparent' ? cfg.bgColor : '#ffffff', cfg.bgOpacity ?? 1),
            padding: `${Math.max(2, (cfg.padding ?? 3) * scale)}px`,
            borderRadius: `${(cfg.borderRadius ?? 4) * scale}px`,
            border: cfg.borderWidth > 0 ? `${cfg.borderWidth * scale}px solid ${cfg.borderColor || '#cbd5e1'}` : '1px solid rgba(15,23,42,0.1)',
          }}
        >
          <svg
            viewBox={`0 0 ${barcodeEncoded.totalWidth} 40`}
            preserveAspectRatio="none"
            className="id-el-barcode-svg"
            style={{ height: `${hPx}px` }}
          >
            {barcodeEncoded.bars.map((bar, idx) => (
              <rect key={idx} x={bar.x} y={0} width={bar.width} height={40} fill={color} />
            ))}
          </svg>
          <div className="id-el-barcode-text" style={{ fontSize: `${Math.max(7, fs)}px`, color, textAlign: align }}>
            {barcodeEncoded.text}
          </div>
        </div>
      );
    }

    if (cfg.kind === 'qrExtra' || key === 'qrCode') {
      return (
        <div
          className="id-el-qr-box"
          style={{
            backgroundColor: design.qrBackground || '#ffffff',
            padding: `${Math.max(2, Math.round(3 * scale))}px`,
            borderRadius: `${(cfg.borderRadius ?? 6) * scale}px`,
            boxShadow: getShadowCss(cfg.shadow),
          }}
        >
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code" className="id-el-qr-img" />
          ) : (
            <div className="id-el-qr-loading">QR</div>
          )}
        </div>
      );
    }

    switch (key) {
      case 'logo':
        return card.logo ? (
          <img
            src={card.logo}
            alt="Logo"
            className="id-el-logo-img"
            style={{
              backgroundColor: card.logoBg || cfg.bgColor || 'rgba(255,255,255,0.92)',
              objectFit: card.logoFit || cfg.fit || 'contain',
              borderRadius: `${(cfg.borderRadius ?? 6) * scale}px`,
            }}
          />
        ) : (
          <div
            className="id-el-logo-placeholder"
            style={{
              backgroundColor: design.accentColor || '#38bdf8',
              color: '#ffffff',
              fontSize: `${Math.max(10, fs)}px`,
              borderRadius: `${(cfg.borderRadius ?? 6) * scale}px`,
            }}
          >
            {(card.orgName || 'ID').slice(0, 2).toUpperCase()}
          </div>
        );

      case 'orgName':
        return (
          <div className="id-el-text id-el-orgname" style={commonTextStyle}>
            {card.orgName || 'ORGANIZATION'}
          </div>
        );

      case 'orgTagline':
        return (
          <div className="id-el-text id-el-tagline" style={commonTextStyle}>
            {card.orgTagline || 'OFFICIAL PASS'}
          </div>
        );

      case 'photo': {
        const shapeClass =
          cfg.shape === 'circle'
            ? 'id-photo-circle'
            : cfg.shape === 'square'
              ? 'id-photo-square'
              : 'id-photo-rounded';
        return (
          <div
            className={`id-el-photo-frame ${shapeClass}`}
            style={{
              borderColor: cfg.borderColor || '#ffffff',
              borderWidth: `${Math.max(1, (cfg.borderWidth ?? 3) * scale)}px`,
              boxShadow: getShadowCss(cfg.shadow),
            }}
          >
            {card.photo ? (
              <img
                src={card.photo}
                alt={card.fullName || 'Member'}
                className="id-el-photo-img"
                style={{
                  transform: `scale(${(card.photoZoom || 100) / 100})`,
                  objectPosition: `50% ${card.photoOffsetY ?? 50}%`,
                }}
              />
            ) : (
              <div className="id-el-photo-empty">
                <User size={Math.round(28 * scale)} />
              </div>
            )}
          </div>
        );
      }

      case 'fullName':
        return (
          <div className="id-el-text id-el-fullname" style={commonTextStyle}>
            {card.fullName || 'Full Name'}
          </div>
        );

      case 'role':
        return (
          <div className="id-el-text id-el-role" style={commonTextStyle}>
            {card.role || 'Designation'}
          </div>
        );

      case 'idNumber':
        return (
          <div className="id-el-idbadge-wrap" style={{ textAlign: align }}>
            <div
              className="id-el-idbadge"
              style={{
                fontSize: `${fs}px`,
                color,
                fontWeight: cfg.fontWeight,
                fontStyle: cfg.fontStyle,
                textTransform: cfg.textTransform,
                letterSpacing: cfg.letterSpacing ? `${cfg.letterSpacing * scale}px` : undefined,
                borderColor: cfg.borderWidth > 0 ? cfg.borderColor : `${design.primaryColor}45`,
                backgroundColor:
                  cfg.bgColor && cfg.bgColor !== 'transparent'
                    ? hexToRgba(cfg.bgColor, cfg.bgOpacity ?? 1)
                    : `${design.primaryColor}16`,
              }}
            >
              <span>ID:</span> {card.idNumber || 'ID-0001'}
            </div>
          </div>
        );

      case 'department':
        return (
          <div className="id-el-text id-el-dept" style={commonTextStyle}>
            {card.department || ''}
          </div>
        );

      case 'detailsGrid': {
        const isStudent = card.profileType === 'student';
        return (
          <div className="id-el-details" style={commonTextStyle}>
            {isStudent && card.rollNumber && <div><strong>Roll No:</strong> {card.rollNumber}</div>}
            {isStudent && (card.semester || card.section) && (
              <div><strong>Class:</strong> {[card.semester, card.section].filter(Boolean).join(' • ')}</div>
            )}
            {isStudent && card.academicYear && <div><strong>Session:</strong> {card.academicYear}</div>}
            {isStudent && card.dob && <div><strong>DOB:</strong> {card.dob}</div>}
            {card.phone && <div><strong>Phone:</strong> {card.phone}</div>}
            {isStudent && card.guardianPhone && <div><strong>Guardian:</strong> {card.guardianPhone}</div>}
            {!isStudent && card.email && <div><strong>Email:</strong> {card.email}</div>}
            {card.bloodGroup && <div><strong>Blood:</strong> {card.bloodGroup}</div>}
            {card.expiryDate && <div><strong>Valid Thru:</strong> {card.expiryDate}</div>}
          </div>
        );
      }

      case 'customFields':
        if (!Array.isArray(card.customFields) || card.customFields.length === 0) return null;
        return (
          <div className="id-el-details" style={commonTextStyle}>
            {card.customFields.filter((f) => f.label || f.value).map((f, idx) => (
              <div key={f.key || idx}>
                <strong>{f.label || f.key}:</strong> {f.value}
              </div>
            ))}
          </div>
        );

      case 'signature':
        return (
          <div className="id-el-signature" style={commonTextStyle}>
            {card.signature ? (
              <img src={card.signature} alt="Signature" className="id-el-sig-img" />
            ) : (
              <div className="id-el-sig-line" style={{ borderColor: color }} />
            )}
            <span>Authorized Signatory</span>
          </div>
        );

      case 'backBadge':
        return (
          <div className="id-back-badge" style={commonTextStyle}>
            <ShieldCheck size={Math.round(13 * scale)} color={design.primaryColor} />
            <span>OFFICIAL CREDENTIAL — {card.orgName || 'ORGANIZATION'}</span>
          </div>
        );

      case 'backNotes':
        return (
          <p className="id-back-notes" style={commonTextStyle}>
            {card.backNotes}
          </p>
        );

      case 'backMeta':
        return (
          <div
            className="id-back-meta-box"
            style={{
              ...commonTextStyle,
              backgroundColor:
                cfg.bgColor && cfg.bgColor !== 'transparent'
                  ? hexToRgba(cfg.bgColor, cfg.bgOpacity ?? 0.5)
                  : 'rgba(148, 163, 184, 0.16)',
            }}
          >
            {card.issueDate && <div><strong>Issued:</strong> {card.issueDate}</div>}
            {card.expiryDate && <div><strong>Expires:</strong> {card.expiryDate}</div>}
            {card.address && <div><strong>Address:</strong> {card.address}</div>}
            {card.backEmergencyContact && (
              <div><strong>Emergency:</strong> {card.backEmergencyContact}</div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  const renderDecorativeShell = () => {
    const headerPct = design.headerHeight ?? 19;
    const headerShapeClass = `id-freeform-header id-header-${design.headerStyle || 'curve'}`;

    return (
      <>
        {side === 'front' && design.showHeaderShape !== false && (
          <div
            className={headerShapeClass}
            style={{
              height: `${headerPct}%`,
              background: `linear-gradient(135deg, ${design.primaryColor || '#1d4ed8'}, ${design.secondaryColor || '#0f172a'})`,
            }}
          />
        )}

        {side === 'back' && design.showBackMagstripe !== false && (
          <div
            className="id-freeform-magstripe"
            style={{ backgroundColor: design.secondaryColor || '#0f172a' }}
          />
        )}

        {design.showBottomBar !== false && (
          <div
            className="id-freeform-bottom-bar"
            style={{ backgroundColor: side === 'back' ? (design.primaryColor || '#1d4ed8') : (design.accentColor || '#38bdf8') }}
          />
        )}
      </>
    );
  };

  const renderFreeform = () => {
    const sortedKeys = Object.keys(elements)
      .filter((k) => isVisibleOnSide(k))
      .sort((a, b) => (elements[a]?.zIndex ?? 10) - (elements[b]?.zIndex ?? 10));

    return (
      <div className="id-freeform-layer">
        {renderDecorativeShell()}

        {sortedKeys.map((key) => {
          const cfg = elements[key] || {};
          const isSelected = showInteractiveUI && selectedElement === key;
          const isDragging = activeAction?.key === key && activeAction?.mode === 'drag';
          const isRotating = activeAction?.key === key && activeAction?.mode === 'rotate';
          const isSquareBox = key === 'photo' || key === 'qrCode' || key === 'logo' || cfg.kind === 'qrExtra';

          const styleObj = {
            left: `${cfg.x ?? 10}%`,
            top: `${cfg.y ?? 10}%`,
            width: `${cfg.width ?? 40}%`,
            zIndex: cfg.zIndex ?? 10,
            opacity: cfg.opacity ?? 1,
            transform: cfg.rotation ? `rotate(${cfg.rotation}deg)` : undefined,
            ...getBoxStyle(cfg),
          };

          if (isSquareBox) {
            styleObj.aspectRatio = '1 / 1';
          }

          return (
            <div
              key={key}
              ref={(node) => {
                itemRefs.current[key] = node;
              }}
              className={`id-freeform-item ${showInteractiveUI ? 'is-interactive' : ''} ${cfg.locked ? 'is-locked' : ''} ${isSelected ? 'is-selected' : ''} ${isDragging ? 'is-dragging' : ''}`}
              style={styleObj}
              onPointerDown={(e) => handlePointerDown(e, key)}
              onDoubleClick={(e) => startInlineEdit(e, key)}
            >
              {renderElementContent(key)}

              {isSelected && (
                <>
                  <div className="id-el-tag" style={{ background: cfg.locked ? '#475569' : '#2563eb' }}>
                    {cfg.locked && <Lock size={9} />}
                    <span>{getElementDisplayName(key, cfg)}</span>
                    {isRotating && <strong>{activeAction.value}°</strong>}
                  </div>

                  {!cfg.locked && (
                    <>
                      <button
                        type="button"
                        className="id-handle id-handle-rotate"
                        title="Drag to rotate (hold Alt for free angle)"
                        onPointerDown={(e) => handleRotateDown(e, key)}
                      >
                        <RotateCw size={10} />
                      </button>
                      <span
                        className="id-handle id-handle-w"
                        title="Resize width"
                        onPointerDown={(e) => handleResizeDown(e, key, 'w')}
                      />
                      <span
                        className="id-handle id-handle-e"
                        title="Resize width"
                        onPointerDown={(e) => handleResizeDown(e, key, 'e')}
                      />
                      <span
                        className="id-handle id-handle-se"
                        title="Resize module"
                        onPointerDown={(e) => handleResizeDown(e, key, 'se')}
                      />
                    </>
                  )}
                </>
              )}
            </div>
          );
        })}

        {showInteractiveUI && guides.v !== null && (
          <div className="id-snap-guide-v" style={{ left: `${guides.v}%` }} />
        )}
        {showInteractiveUI && guides.h !== null && (
          <div className="id-snap-guide-h" style={{ top: `${guides.h}%` }} />
        )}
      </div>
    );
  };

  const renderStructuredFront = () => {
    const isLandscape = (design.widthMm || 54) > (design.heightMm || 85.6);
    const headerClass = `id-header-shape id-header-${design.headerStyle || 'curve'}`;

    return (
      <div className={`id-structured-shell ${isLandscape ? 'is-landscape' : 'is-portrait'}`}>
        <div
          className={headerClass}
          style={{
            background: `linear-gradient(135deg, ${design.primaryColor || '#1d4ed8'}, ${design.secondaryColor || '#0f172a'})`,
          }}
        >
          <div className="id-header-row">
            {isVisibleOnSide('logo') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'logo' ? 'is-selected' : ''}`}
                style={{ width: `${Math.max(24, Math.round(34 * scale))}px`, height: `${Math.max(24, Math.round(34 * scale))}px` }}
                onPointerDown={(e) => handlePointerDown(e, 'logo')}
              >
                {renderElementContent('logo')}
              </div>
            )}
            <div className="id-header-titles">
              {isVisibleOnSide('orgName') && (
                <div
                  className={`id-struct-slot ${showInteractiveUI && selectedElement === 'orgName' ? 'is-selected' : ''}`}
                  onPointerDown={(e) => handlePointerDown(e, 'orgName')}
                >
                  {renderElementContent('orgName')}
                </div>
              )}
              {isVisibleOnSide('orgTagline') && (
                <div
                  className={`id-struct-slot ${showInteractiveUI && selectedElement === 'orgTagline' ? 'is-selected' : ''}`}
                  onPointerDown={(e) => handlePointerDown(e, 'orgTagline')}
                >
                  {renderElementContent('orgTagline')}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`id-structured-body ${isLandscape ? 'is-landscape-body' : ''}`}>
          {isVisibleOnSide('photo') && (
            <div
              className={`id-struct-photo-wrap ${showInteractiveUI && selectedElement === 'photo' ? 'is-selected' : ''}`}
              style={{
                width: `${Math.round(((elements.photo?.width || 38) / 100) * widthPx)}px`,
                height: `${Math.round(((elements.photo?.width || 38) / 100) * widthPx)}px`,
              }}
              onPointerDown={(e) => handlePointerDown(e, 'photo')}
            >
              {renderElementContent('photo')}
            </div>
          )}

          <div className="id-structured-info">
            {isVisibleOnSide('fullName') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'fullName' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'fullName')}
              >
                {renderElementContent('fullName')}
              </div>
            )}
            {isVisibleOnSide('role') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'role' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'role')}
              >
                {renderElementContent('role')}
              </div>
            )}
            {isVisibleOnSide('idNumber') && (
              <div
                className={`id-struct-slot id-struct-center ${showInteractiveUI && selectedElement === 'idNumber' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'idNumber')}
              >
                {renderElementContent('idNumber')}
              </div>
            )}
            {isVisibleOnSide('department') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'department' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'department')}
              >
                {renderElementContent('department')}
              </div>
            )}
          </div>
        </div>

        <div className="id-structured-footer">
          <div className="id-footer-meta">
            {isVisibleOnSide('detailsGrid') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'detailsGrid' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'detailsGrid')}
              >
                {renderElementContent('detailsGrid')}
              </div>
            )}
            {isVisibleOnSide('customFields') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'customFields' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'customFields')}
              >
                {renderElementContent('customFields')}
              </div>
            )}
            {isVisibleOnSide('signature') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'signature' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'signature')}
              >
                {renderElementContent('signature')}
              </div>
            )}
          </div>
          {isVisibleOnSide('qrCode') && (
            <div
              className={`id-struct-qr ${showInteractiveUI && selectedElement === 'qrCode' ? 'is-selected' : ''}`}
              style={{
                width: `${Math.round(((elements.qrCode?.width || 24) / 100) * widthPx)}px`,
                height: `${Math.round(((elements.qrCode?.width || 24) / 100) * widthPx)}px`,
              }}
              onPointerDown={(e) => handlePointerDown(e, 'qrCode')}
            >
              {renderElementContent('qrCode')}
            </div>
          )}
        </div>

        {design.showBottomBar !== false && (
          <div
            className="id-bottom-accent-bar"
            style={{ backgroundColor: design.accentColor || '#38bdf8' }}
          />
        )}
      </div>
    );
  };

  const renderStructuredBack = () => {
    const backColor = design.backTextColor || '#0f172a';
    return (
      <div className="id-structured-shell id-back-shell" style={{ color: backColor }}>
        {design.showBackMagstripe !== false && (
          <div
            className="id-back-magstripe"
            style={{ backgroundColor: design.secondaryColor || '#0f172a' }}
          />
        )}
        <div className="id-back-content" style={{ fontSize: `${Math.round(9.5 * scale)}px` }}>
          {isVisibleOnSide('backBadge') && (
            <div
              className={`id-struct-slot ${showInteractiveUI && selectedElement === 'backBadge' ? 'is-selected' : ''}`}
              onPointerDown={(e) => handlePointerDown(e, 'backBadge')}
            >
              {renderElementContent('backBadge')}
            </div>
          )}

          {isVisibleOnSide('backNotes') && (
            <div
              className={`id-struct-slot ${showInteractiveUI && selectedElement === 'backNotes' ? 'is-selected' : ''}`}
              onPointerDown={(e) => handlePointerDown(e, 'backNotes')}
            >
              {renderElementContent('backNotes')}
            </div>
          )}

          {isVisibleOnSide('backMeta') && (
            <div
              className={`id-struct-slot ${showInteractiveUI && selectedElement === 'backMeta' ? 'is-selected' : ''}`}
              onPointerDown={(e) => handlePointerDown(e, 'backMeta')}
            >
              {renderElementContent('backMeta')}
            </div>
          )}

          {isVisibleOnSide('barcode') && (
            <div
              className={`id-struct-slot ${showInteractiveUI && selectedElement === 'barcode' ? 'is-selected' : ''}`}
              onPointerDown={(e) => handlePointerDown(e, 'barcode')}
            >
              {renderElementContent('barcode')}
            </div>
          )}

          <div className="id-back-bottom-row">
            {isVisibleOnSide('signature') && (
              <div
                className={`id-struct-slot ${showInteractiveUI && selectedElement === 'signature' ? 'is-selected' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, 'signature')}
              >
                {renderElementContent('signature')}
              </div>
            )}
            {isVisibleOnSide('qrCode') && (
              <div
                className={`id-struct-qr ${showInteractiveUI && selectedElement === 'qrCode' ? 'is-selected' : ''}`}
                style={{
                  width: `${Math.round(((elements.qrCode?.width || 24) / 100) * widthPx)}px`,
                  height: `${Math.round(((elements.qrCode?.width || 24) / 100) * widthPx)}px`,
                }}
                onPointerDown={(e) => handlePointerDown(e, 'qrCode')}
              >
                {renderElementContent('qrCode')}
              </div>
            )}
          </div>
        </div>
        {design.showBottomBar !== false && (
          <div
            className="id-bottom-accent-bar"
            style={{ backgroundColor: design.primaryColor || '#1d4ed8' }}
          />
        )}
      </div>
    );
  };

  return (
    <div
      ref={setCombinedRef}
      className={`id-card-surface ${getPatternClass(side === 'front' ? design.pattern : 'none')}`}
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        borderRadius: `${Math.round((design.borderRadius ?? 14) * scale)}px`,
        fontFamily: design.fontFamily,
        ...cardBackground,
      }}
      onClick={() => showInteractiveUI && onSelectElement && onSelectElement(null)}
    >
      {showInteractiveUI && showGrid && <div className="id-canvas-grid-overlay" />}

      {design.watermarkText && (
        <div
          className="id-watermark-layer"
          style={{ opacity: design.watermarkOpacity ?? 0.07 }}
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <span key={idx}>{design.watermarkText}</span>
          ))}
        </div>
      )}

      {design.showLanyardHole && <div className="id-lanyard-slot" />}

      {design.layoutMode === 'freeform'
        ? renderFreeform()
        : side === 'back'
          ? renderStructuredBack()
          : renderStructuredFront()}
    </div>
  );
}
