import React, { useState } from 'react';
import {
  RotateCcw,
  Save,
  Upload,
  Eye,
  EyeOff,
  Move,
  Layers,
  Palette,
  Shield,
  Plus,
  Trash2,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  AlignCenterHorizontal,
  AlignCenterVertical,
  Copy,
} from 'lucide-react';
import {
  CARD_FORMATS,
  DEFAULT_ELEMENTS,
  DESIGN_PRESETS,
  FONT_FAMILIES,
  createCustomElement,
  getElementDisplayName,
  reflowElementsForOrientation,
} from '../config/cardSchema.js';

export default function DesignPanel({
  design,
  onChange,
  selectedElement,
  onSelectElement,
  previewSide = 'front',
  onSaveTemplate,
}) {
  const [panelTab, setPanelTab] = useState('modules'); // 'modules' | 'theme' | 'security'
  const [layerSideFilter, setLayerSideFilter] = useState('all'); // 'all' | 'front' | 'back'

  const elements = design.elements || {};
  const activeKey = selectedElement && elements[selectedElement] ? selectedElement : 'photo';
  const activeEl = elements[activeKey] || {};
  const isCustomModule = activeEl.kind && activeEl.kind !== 'builtin';

  const updateDesign = (patch) => {
    onChange({ ...design, ...patch });
  };

  const updateElement = (key, patch) => {
    onChange({
      ...design,
      elements: {
        ...elements,
        [key]: {
          ...(elements[key] || {}),
          ...patch,
        },
      },
    });
  };

  const handleAddCustomModule = (kind) => {
    const targetSide = previewSide === 'back' ? 'back' : 'front';
    const { id, config } = createCustomElement(kind, targetSide, elements);
    onChange({
      ...design,
      layoutMode: 'freeform',
      elements: {
        ...elements,
        [id]: config,
      },
    });
    onSelectElement(id);
  };

  const handleDuplicateModule = (key) => {
    const src = elements[key];
    if (!src) return;
    const maxZ = Object.values(elements).reduce((m, el) => Math.max(m, el?.zIndex || 10), 15);
    const id = `mod_${src.kind || 'copy'}_${Date.now().toString(36)}`;
    const copy = {
      ...structuredClone(src),
      kind: src.kind === 'builtin' ? (key === 'qrCode' ? 'qrExtra' : 'customText') : src.kind,
      label: `${getElementDisplayName(key, src)} Copy`,
      x: Math.min(82, (src.x ?? 10) + 4),
      y: Math.min(86, (src.y ?? 10) + 4),
      zIndex: maxZ + 1,
      locked: false,
    };
    onChange({
      ...design,
      layoutMode: 'freeform',
      elements: {
        ...elements,
        [id]: copy,
      },
    });
    onSelectElement(id);
  };

  const handleDeleteModule = (key) => {
    const cfg = elements[key];
    if (!cfg || cfg.kind === 'builtin') return;
    const next = { ...elements };
    delete next[key];
    onChange({ ...design, elements: next });
    onSelectElement('photo');
  };

  const handleNudgeZ = (key, delta) => {
    const curr = elements[key]?.zIndex ?? 10;
    updateElement(key, { zIndex: Math.max(1, Math.min(99, curr + delta)) });
  };

  const handleBringToFront = (key) => {
    const maxZ = Object.values(elements).reduce((m, el) => Math.max(m, el?.zIndex || 10), 15);
    updateElement(key, { zIndex: maxZ + 1 });
  };

  const handleSendToBack = (key) => {
    const minZ = Object.values(elements).reduce((m, el) => Math.min(m, el?.zIndex || 10), 10);
    updateElement(key, { zIndex: Math.max(1, minZ - 1) });
  };

  const handleFormatChange = (formatId) => {
    const found = CARD_FORMATS.find((f) => f.id === formatId);
    if (!found) return;
    const reflowed =
      found.orientation !== design.orientation
        ? reflowElementsForOrientation(elements, found.orientation)
        : elements;
    updateDesign({
      format: found.id,
      widthMm: found.widthMm,
      heightMm: found.heightMm,
      orientation: found.orientation,
      elements: reflowed,
    });
  };

  const handleSwapOrientation = () => {
    const nextOrientation = design.orientation === 'portrait' ? 'landscape' : 'portrait';
    updateDesign({
      widthMm: design.heightMm,
      heightMm: design.widthMm,
      orientation: nextOrientation,
      elements: reflowElementsForOrientation(elements, nextOrientation),
    });
  };

  const handleBgImage = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateDesign({
        backgroundType: 'image',
        backgroundImage: String(reader.result),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCustomModuleImage = (key, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateElement(key, { src: String(reader.result) });
    };
    reader.readAsDataURL(file);
  };

  const sortedLayerKeys = Object.keys(elements)
    .filter((k) => layerSideFilter === 'all' || (elements[k]?.side || 'front') === layerSideFilter)
    .sort((a, b) => (elements[b]?.zIndex ?? 10) - (elements[a]?.zIndex ?? 10));

  const supportsTypography =
    !['photo', 'qrCode', 'logo', 'divider', 'image'].includes(activeKey) &&
    !['divider', 'image', 'qrExtra'].includes(activeEl.kind);

  const supportsHeight =
    activeKey === 'barcode' ||
    activeEl.kind === 'barcode' ||
    activeEl.kind === 'divider' ||
    activeEl.kind === 'image';

  return (
    <div className="panel-stack">
      <div className="design-inner-tabs">
        <button
          type="button"
          className={`design-tab-pill ${panelTab === 'modules' ? 'is-active' : ''}`}
          onClick={() => setPanelTab('modules')}
        >
          <Layers size={14} /> Modules & Layers
        </button>
        <button
          type="button"
          className={`design-tab-pill ${panelTab === 'theme' ? 'is-active' : ''}`}
          onClick={() => setPanelTab('theme')}
        >
          <Palette size={14} /> Theme & Format
        </button>
        <button
          type="button"
          className={`design-tab-pill ${panelTab === 'security' ? 'is-active' : ''}`}
          onClick={() => setPanelTab('security')}
        >
          <Shield size={14} /> Security & Extras
        </button>
      </div>

      {panelTab === 'modules' && (
        <>
          <div className="panel-section">
            <div className="section-head">
              <h3>Add New Module to Card</h3>
              <span className="pill-badge-sm">Adds to {previewSide.toUpperCase()}</span>
            </div>
            <div className="add-module-grid">
              <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddCustomModule('customText')}>
                <Plus size={12} /> Custom Text
              </button>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddCustomModule('badge')}>
                <Plus size={12} /> Pill Badge
              </button>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddCustomModule('barcode')}>
                <Plus size={12} /> 1D Barcode
              </button>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddCustomModule('divider')}>
                <Plus size={12} /> Accent Bar
              </button>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddCustomModule('image')}>
                <Plus size={12} /> Stamp / Image
              </button>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => handleAddCustomModule('qrExtra')}>
                <Plus size={12} /> Extra QR
              </button>
            </div>
          </div>

          <div className="panel-section">
            <div className="section-head">
              <h3>Card Modules & Layer Stack</h3>
              <div className="inline-actions">
                {['all', 'front', 'back'].map((sideOpt) => (
                  <button
                    key={sideOpt}
                    type="button"
                    className={`mini-filter-btn ${layerSideFilter === sideOpt ? 'is-active' : ''}`}
                    onClick={() => setLayerSideFilter(sideOpt)}
                  >
                    {sideOpt === 'all' ? 'All' : sideOpt === 'front' ? 'Front' : 'Back'}
                  </button>
                ))}
              </div>
            </div>

            <div className="layer-stack-list">
              {sortedLayerKeys.map((key) => {
                const cfg = elements[key] || {};
                const isActive = activeKey === key;
                return (
                  <div
                    key={key}
                    className={`layer-row ${isActive ? 'is-active' : ''} ${!cfg.visible ? 'is-hidden-layer' : ''}`}
                    onClick={() => onSelectElement(key)}
                  >
                    <div className="layer-row-left">
                      <span className="layer-side-chip">{(cfg.side || 'front') === 'back' ? 'B' : 'F'}</span>
                      <span className="layer-name">{getElementDisplayName(key, cfg)}</span>
                    </div>

                    <div className="layer-row-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="layer-icon-btn"
                        title="Move Layer Up"
                        onClick={() => handleNudgeZ(key, 1)}
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="layer-icon-btn"
                        title="Move Layer Down"
                        onClick={() => handleNudgeZ(key, -1)}
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className={`layer-icon-btn ${cfg.locked ? 'is-flagged' : ''}`}
                        title={cfg.locked ? 'Unlock position' : 'Lock position'}
                        onClick={() => updateElement(key, { locked: !cfg.locked })}
                      >
                        {cfg.locked ? <Lock size={12} /> : <Unlock size={12} />}
                      </button>
                      <button
                        type="button"
                        className="layer-icon-btn"
                        title={cfg.visible ? 'Hide module' : 'Show module'}
                        onClick={() => updateElement(key, { visible: !cfg.visible })}
                      >
                        {cfg.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      {cfg.kind && cfg.kind !== 'builtin' && (
                        <button
                          type="button"
                          className="layer-icon-btn danger"
                          title="Delete custom module"
                          onClick={() => handleDeleteModule(key)}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel-section">
            <div className="section-head">
              <h3>Inspector: {getElementDisplayName(activeKey, activeEl)}</h3>
              <div className="inline-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  title="Duplicate as custom module"
                  onClick={() => handleDuplicateModule(activeKey)}
                >
                  <Copy size={12} /> Duplicate
                </button>
                {isCustomModule && (
                  <button
                    type="button"
                    className="btn btn-outline btn-xs danger-text"
                    onClick={() => handleDeleteModule(activeKey)}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                )}
              </div>
            </div>

            <div className="element-inspector">
              <div className="quick-align-bar">
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  title="Center Horizontally"
                  onClick={() => updateElement(activeKey, { x: Math.round((50 - (activeEl.width || 40) / 2) * 10) / 10 })}
                >
                  <AlignCenterHorizontal size={13} /> Center X
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  title="Center Vertically"
                  onClick={() => updateElement(activeKey, { y: 45 })}
                >
                  <AlignCenterVertical size={13} /> Center Y
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => handleBringToFront(activeKey)}
                >
                  Front
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => handleSendToBack(activeKey)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => updateElement(activeKey, { rotation: 0 })}
                >
                  0°
                </button>
              </div>

              {(activeEl.kind === 'customText' || activeEl.kind === 'badge') && (
                <div className="form-grid-2">
                  <label className="field">
                    <span>Module Label</span>
                    <input
                      type="text"
                      value={activeEl.label || ''}
                      onChange={(e) => updateElement(activeKey, { label: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span>Text (supports &#123;&#123;fullName&#125;&#125;, &#123;&#123;idNumber&#125;&#125;)</span>
                    <input
                      type="text"
                      value={activeEl.text || ''}
                      onChange={(e) => updateElement(activeKey, { text: e.target.value })}
                    />
                  </label>
                </div>
              )}

              {activeEl.kind === 'image' && (
                <div className="upload-inline-row">
                  <label className="btn btn-primary btn-xs upload-label">
                    <Upload size={13} /> {activeEl.src ? 'Change Image / Stamp' : 'Upload Image / Stamp'}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => handleCustomModuleImage(activeKey, e.target.files?.[0])}
                    />
                  </label>
                  <select
                    className="compact-select"
                    value={activeEl.fit || 'contain'}
                    onChange={(e) => updateElement(activeKey, { fit: e.target.value })}
                  >
                    <option value="contain">Contain</option>
                    <option value="cover">Cover</option>
                  </select>
                </div>
              )}

              <div className="form-grid-2">
                <label className="field">
                  <span>Card Side</span>
                  <select
                    value={activeEl.side || 'front'}
                    onChange={(e) => updateElement(activeKey, { side: e.target.value })}
                  >
                    <option value="front">Front Side</option>
                    <option value="back">Back Side</option>
                  </select>
                </label>

                <label className="field">
                  <span>Visibility & Lock</span>
                  <div className="inline-actions">
                    <label className="checkbox-inline">
                      <input
                        type="checkbox"
                        checked={Boolean(activeEl.visible)}
                        onChange={(e) => updateElement(activeKey, { visible: e.target.checked })}
                      />
                      <span>Show</span>
                    </label>
                    <label className="checkbox-inline">
                      <input
                        type="checkbox"
                        checked={Boolean(activeEl.locked)}
                        onChange={(e) => updateElement(activeKey, { locked: e.target.checked })}
                      />
                      <span>Lock</span>
                    </label>
                  </div>
                </label>

                <label className="field">
                  <span>X Position ({activeEl.x ?? 10}%)</span>
                  <input
                    type="range"
                    min="-5"
                    max="95"
                    step="0.5"
                    value={activeEl.x ?? 10}
                    onChange={(e) => updateElement(activeKey, { x: Number(e.target.value) })}
                  />
                </label>

                <label className="field">
                  <span>Y Position ({activeEl.y ?? 10}%)</span>
                  <input
                    type="range"
                    min="-3"
                    max="95"
                    step="0.5"
                    value={activeEl.y ?? 10}
                    onChange={(e) => updateElement(activeKey, { y: Number(e.target.value) })}
                  />
                </label>

                <label className="field">
                  <span>Width ({activeEl.width ?? 40}%)</span>
                  <input
                    type="range"
                    min="8"
                    max="98"
                    step="0.5"
                    value={activeEl.width ?? 40}
                    onChange={(e) => updateElement(activeKey, { width: Number(e.target.value) })}
                  />
                </label>

                {supportsHeight ? (
                  <label className="field">
                    <span>Height ({activeEl.height ?? 12}%)</span>
                    <input
                      type="range"
                      min="1"
                      max="60"
                      step="0.5"
                      value={activeEl.height ?? 12}
                      onChange={(e) => updateElement(activeKey, { height: Number(e.target.value) })}
                    />
                  </label>
                ) : (
                  <label className="field">
                    <span>Rotation ({activeEl.rotation ?? 0}°)</span>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      value={activeEl.rotation ?? 0}
                      onChange={(e) => updateElement(activeKey, { rotation: Number(e.target.value) })}
                    />
                  </label>
                )}

                {supportsHeight && (
                  <label className="field">
                    <span>Rotation ({activeEl.rotation ?? 0}°)</span>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      value={activeEl.rotation ?? 0}
                      onChange={(e) => updateElement(activeKey, { rotation: Number(e.target.value) })}
                    />
                  </label>
                )}

                <label className="field">
                  <span>Opacity ({Math.round((activeEl.opacity ?? 1) * 100)}%)</span>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={activeEl.opacity ?? 1}
                    onChange={(e) => updateElement(activeKey, { opacity: Number(e.target.value) })}
                  />
                </label>
              </div>

              {supportsTypography && (
                <div className="inspector-subgroup">
                  <span className="subgroup-title">Typography & Color</span>
                  <div className="form-grid-2">
                    <label className="field">
                      <span>Font Size ({activeEl.fontSize || 12}px)</span>
                      <input
                        type="range"
                        min="6"
                        max="34"
                        step="0.5"
                        value={activeEl.fontSize || 12}
                        onChange={(e) => updateElement(activeKey, { fontSize: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field">
                      <span>Text Color</span>
                      <input
                        type="color"
                        value={activeEl.color || '#0f172a'}
                        onChange={(e) => updateElement(activeKey, { color: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Font Weight</span>
                      <select
                        value={activeEl.fontWeight || 700}
                        onChange={(e) => updateElement(activeKey, { fontWeight: Number(e.target.value) })}
                      >
                        <option value={400}>Regular (400)</option>
                        <option value={500}>Medium (500)</option>
                        <option value={600}>SemiBold (600)</option>
                        <option value={700}>Bold (700)</option>
                        <option value={800}>ExtraBold (800)</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Text Align</span>
                      <select
                        value={activeEl.align || 'center'}
                        onChange={(e) => updateElement(activeKey, { align: e.target.value })}
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Text Transform</span>
                      <select
                        value={activeEl.textTransform || 'none'}
                        onChange={(e) => updateElement(activeKey, { textTransform: e.target.value })}
                      >
                        <option value="none">Normal</option>
                        <option value="uppercase">UPPERCASE</option>
                        <option value="capitalize">Capitalize</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Letter Spacing ({activeEl.letterSpacing ?? 0}px)</span>
                      <input
                        type="range"
                        min="-1"
                        max="6"
                        step="0.2"
                        value={activeEl.letterSpacing ?? 0}
                        onChange={(e) => updateElement(activeKey, { letterSpacing: Number(e.target.value) })}
                      />
                    </label>
                  </div>
                </div>
              )}

              {activeKey === 'photo' && (
                <div className="inspector-subgroup">
                  <span className="subgroup-title">Photo Frame</span>
                  <div className="form-grid-2">
                    <label className="field">
                      <span>Photo Shape</span>
                      <select
                        value={activeEl.shape || 'rounded'}
                        onChange={(e) => updateElement('photo', { shape: e.target.value })}
                      >
                        <option value="rounded">Rounded Card</option>
                        <option value="circle">Circle Avatar</option>
                        <option value="square">Sharp Square</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Border Color</span>
                      <input
                        type="color"
                        value={activeEl.borderColor || '#ffffff'}
                        onChange={(e) => updateElement('photo', { borderColor: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Border Width ({activeEl.borderWidth ?? 3}px)</span>
                      <input
                        type="range"
                        min="0"
                        max="8"
                        value={activeEl.borderWidth ?? 3}
                        onChange={(e) => updateElement('photo', { borderWidth: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field">
                      <span>Drop Shadow</span>
                      <select
                        value={activeEl.shadow || 'sm'}
                        onChange={(e) => updateElement('photo', { shadow: e.target.value })}
                      >
                        <option value="none">None</option>
                        <option value="sm">Soft</option>
                        <option value="md">Strong</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}

              {activeKey !== 'photo' && (
                <div className="inspector-subgroup">
                  <span className="subgroup-title">Background, Border & Shadow</span>
                  <div className="form-grid-2">
                    <label className="field">
                      <span>Box Fill Color</span>
                      <div className="input-with-action">
                        <input
                          type="color"
                          value={activeEl.bgColor && activeEl.bgColor !== 'transparent' ? activeEl.bgColor : '#ffffff'}
                          onChange={(e) => updateElement(activeKey, { bgColor: e.target.value })}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => updateElement(activeKey, { bgColor: 'transparent' })}
                        >
                          Clear
                        </button>
                      </div>
                    </label>
                    <label className="field">
                      <span>Corner Radius ({activeEl.borderRadius ?? 4}px)</span>
                      <input
                        type="range"
                        min="0"
                        max="32"
                        value={activeEl.borderRadius ?? 4}
                        onChange={(e) => updateElement(activeKey, { borderRadius: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field">
                      <span>Padding ({activeEl.padding ?? 0}px)</span>
                      <input
                        type="range"
                        min="0"
                        max="14"
                        value={activeEl.padding ?? 0}
                        onChange={(e) => updateElement(activeKey, { padding: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field">
                      <span>Shadow</span>
                      <select
                        value={activeEl.shadow || 'none'}
                        onChange={(e) => updateElement(activeKey, { shadow: e.target.value })}
                      >
                        <option value="none">None</option>
                        <option value="sm">Soft</option>
                        <option value="md">Strong</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Border Width ({activeEl.borderWidth ?? 0}px)</span>
                      <input
                        type="range"
                        min="0"
                        max="5"
                        value={activeEl.borderWidth ?? 0}
                        onChange={(e) => updateElement(activeKey, { borderWidth: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field">
                      <span>Border Color</span>
                      <input
                        type="color"
                        value={activeEl.borderColor || '#cbd5e1'}
                        onChange={(e) => updateElement(activeKey, { borderColor: e.target.value })}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {panelTab === 'theme' && (
        <>
          <div className="panel-section">
            <div className="section-head">
              <h3>My Choice Presets</h3>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const name = window.prompt('Save current design as template name:', design.name || 'My Custom Design');
                  if (name && name.trim()) {
                    onSaveTemplate(name.trim());
                  }
                }}
              >
                <Save size={14} /> Save Template
              </button>
            </div>
            <div className="preset-grid">
              {DESIGN_PRESETS.map((preset) => (
                <button
                  key={preset.presetId}
                  type="button"
                  className={`preset-chip ${design.presetId === preset.presetId ? 'is-active' : ''}`}
                  onClick={() => onChange(structuredClone(preset))}
                >
                  <span
                    className="preset-swatch"
                    style={{
                      background: `linear-gradient(135deg, ${preset.primaryColor}, ${preset.accentColor})`,
                    }}
                  />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="panel-section">
            <div className="section-head">
              <h3>Card Format & Layout Mode</h3>
              <button type="button" className="btn btn-outline btn-xs" onClick={handleSwapOrientation}>
                Flip & Reflow
              </button>
            </div>

            <div className="form-grid-2">
              <label className="field">
                <span>Card Size Format</span>
                <select value={design.format} onChange={(e) => handleFormatChange(e.target.value)}>
                  {CARD_FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Positioning Mode</span>
                <select
                  value={design.layoutMode}
                  onChange={(e) => updateDesign({ layoutMode: e.target.value })}
                >
                  <option value="freeform">Freeform Drag & Move</option>
                  <option value="structured">Structured Auto-Layout</option>
                </select>
              </label>

              <label className="field">
                <span>Width (mm)</span>
                <input
                  type="number"
                  min="30"
                  max="160"
                  step="0.5"
                  value={design.widthMm}
                  onChange={(e) => updateDesign({ format: 'custom', widthMm: Number(e.target.value) || 54 })}
                />
              </label>
              <label className="field">
                <span>Height (mm)</span>
                <input
                  type="number"
                  min="30"
                  max="200"
                  step="0.5"
                  value={design.heightMm}
                  onChange={(e) => updateDesign({ format: 'custom', heightMm: Number(e.target.value) || 85.6 })}
                />
              </label>

              <label className="field">
                <span>Corner Radius ({design.borderRadius}px)</span>
                <input
                  type="range"
                  min="0"
                  max="30"
                  value={design.borderRadius}
                  onChange={(e) => updateDesign({ borderRadius: Number(e.target.value) })}
                />
              </label>

              <label className="field">
                <span>Header Banner Height ({design.headerHeight ?? 19}%)</span>
                <input
                  type="range"
                  min="10"
                  max="34"
                  value={design.headerHeight ?? 19}
                  onChange={(e) => updateDesign({ headerHeight: Number(e.target.value) })}
                />
              </label>
            </div>

            {design.layoutMode === 'freeform' && (
              <div className="info-banner">
                <Move size={14} />
                <span>Drag, resize & rotate modules directly on the card. Hold Alt to disable snapping.</span>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() =>
                    updateDesign({
                      elements:
                        design.orientation === 'landscape'
                          ? reflowElementsForOrientation(DEFAULT_ELEMENTS, 'landscape')
                          : structuredClone(DEFAULT_ELEMENTS),
                    })
                  }
                >
                  <RotateCcw size={12} /> Reset
                </button>
              </div>
            )}
          </div>

          <div className="panel-section">
            <h3>Colors, Header & Background</h3>
            <div className="form-grid-2">
              <label className="field">
                <span>Header Style</span>
                <select value={design.headerStyle} onChange={(e) => updateDesign({ headerStyle: e.target.value })}>
                  <option value="curve">Curved Banner</option>
                  <option value="banner">Classic Full Banner</option>
                  <option value="stripe">Left Accent Stripe</option>
                  <option value="minimal">Minimal Clean</option>
                </select>
              </label>

              <label className="field">
                <span>Pattern Overlay</span>
                <select value={design.pattern} onChange={(e) => updateDesign({ pattern: e.target.value })}>
                  <option value="none">None</option>
                  <option value="dots">Micro Dots</option>
                  <option value="grid">Tech Grid</option>
                  <option value="waves">Diagonal Stripes</option>
                  <option value="diagonal">Cross Hatch</option>
                </select>
              </label>

              <label className="field">
                <span>Background Type</span>
                <select value={design.backgroundType} onChange={(e) => updateDesign({ backgroundType: e.target.value })}>
                  <option value="solid">Solid Color</option>
                  <option value="gradient">Linear Gradient</option>
                  <option value="image">Custom Image</option>
                </select>
              </label>

              <label className="field">
                <span>Global Font Family</span>
                <select value={design.fontFamily} onChange={(e) => updateDesign({ fontFamily: e.target.value })}>
                  {FONT_FAMILIES.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="color-grid">
              <label className="color-picker">
                <span>Primary</span>
                <input type="color" value={design.primaryColor} onChange={(e) => updateDesign({ primaryColor: e.target.value })} />
              </label>
              <label className="color-picker">
                <span>Secondary</span>
                <input type="color" value={design.secondaryColor} onChange={(e) => updateDesign({ secondaryColor: e.target.value })} />
              </label>
              <label className="color-picker">
                <span>Accent</span>
                <input type="color" value={design.accentColor} onChange={(e) => updateDesign({ accentColor: e.target.value })} />
              </label>
              {design.backgroundType === 'solid' && (
                <label className="color-picker">
                  <span>Card BG</span>
                  <input type="color" value={design.backgroundColor} onChange={(e) => updateDesign({ backgroundColor: e.target.value })} />
                </label>
              )}
              {design.backgroundType === 'gradient' && (
                <>
                  <label className="color-picker">
                    <span>Grad Start</span>
                    <input type="color" value={design.gradientStart} onChange={(e) => updateDesign({ gradientStart: e.target.value })} />
                  </label>
                  <label className="color-picker">
                    <span>Grad End</span>
                    <input type="color" value={design.gradientEnd} onChange={(e) => updateDesign({ gradientEnd: e.target.value })} />
                  </label>
                </>
              )}
              <label className="color-picker">
                <span>QR Dark</span>
                <input type="color" value={design.qrForeground} onChange={(e) => updateDesign({ qrForeground: e.target.value })} />
              </label>
              <label className="color-picker">
                <span>QR BG</span>
                <input type="color" value={design.qrBackground} onChange={(e) => updateDesign({ qrBackground: e.target.value })} />
              </label>
              <label className="color-picker">
                <span>Back BG</span>
                <input type="color" value={design.backBackgroundColor} onChange={(e) => updateDesign({ backBackgroundColor: e.target.value })} />
              </label>
            </div>

            {design.backgroundType === 'image' && (
              <div className="upload-inline-row">
                <label className="btn btn-outline btn-sm upload-label">
                  <Upload size={14} /> Choose Background Image
                  <input type="file" accept="image/*" hidden onChange={(e) => handleBgImage(e.target.files?.[0])} />
                </label>
                {design.backgroundImage && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => updateDesign({ backgroundType: 'solid', backgroundImage: '' })}
                  >
                    Clear Image
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {panelTab === 'security' && (
        <>
          <div className="panel-section">
            <h3>Security Watermark & Card Shell</h3>
            <div className="form-grid-2">
              <label className="field">
                <span>Diagonal Watermark Text</span>
                <input
                  type="text"
                  value={design.watermarkText || ''}
                  onChange={(e) => updateDesign({ watermarkText: e.target.value })}
                  placeholder="e.g. VERIFIED • OFFICIAL"
                />
              </label>
              <label className="field">
                <span>Watermark Opacity ({Math.round((design.watermarkOpacity ?? 0.07) * 100)}%)</span>
                <input
                  type="range"
                  min="0.02"
                  max="0.25"
                  step="0.01"
                  value={design.watermarkOpacity ?? 0.07}
                  onChange={(e) => updateDesign({ watermarkOpacity: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="toggle-list">
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={design.showHeaderShape !== false}
                  onChange={(e) => updateDesign({ showHeaderShape: e.target.checked })}
                />
                <span>Show Header Banner Shape</span>
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={design.showBottomBar !== false}
                  onChange={(e) => updateDesign({ showBottomBar: e.target.checked })}
                />
                <span>Show Bottom Accent Strip</span>
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={Boolean(design.showBackSide)}
                  onChange={(e) => updateDesign({ showBackSide: e.target.checked })}
                />
                <span>Enable Back Side of Card</span>
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={design.showBackMagstripe !== false}
                  onChange={(e) => updateDesign({ showBackMagstripe: e.target.checked })}
                />
                <span>Show Back Magnetic Stripe</span>
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={Boolean(design.showLanyardHole)}
                  onChange={(e) => updateDesign({ showLanyardHole: e.target.checked })}
                />
                <span>Show Lanyard Punch Slot</span>
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={design.snapToGrid !== false}
                  onChange={(e) => updateDesign({ snapToGrid: e.target.checked })}
                />
                <span>Enable Smart Snap & Alignment Guides</span>
              </label>
            </div>
          </div>

          <div className="panel-section">
            <h3>Quick Security & Barcode Presets</h3>
            <div className="inline-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => updateElement('barcode', { visible: !elements.barcode?.visible })}
              >
                {elements.barcode?.visible ? 'Hide 1D Barcode' : 'Enable 1D Barcode (Back)'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => updateDesign({ watermarkText: design.watermarkText ? '' : 'OFFICIAL CREDENTIAL • VERIFIED' })}
              >
                {design.watermarkText ? 'Clear Watermark' : 'Apply Official Watermark'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
