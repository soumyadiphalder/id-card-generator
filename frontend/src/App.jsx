import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CreditCard,
  Layers,
  Palette,
  Database,
  Printer,
  Download,
  FlipHorizontal,
  Sparkles,
  Undo2,
  Redo2,
  Grid3x3,
  Magnet,
  Lock,
  Unlock,
  EyeOff,
  Trash2,
  AlignCenterHorizontal,
  Move,
} from 'lucide-react';
import {
  createDefaultCardData,
  createDefaultDesign,
  getElementDisplayName,
  normalizeDesign,
} from './config/cardSchema.js';
import { api } from './services/api.js';
import { downloadSingleCardImage } from './utils/exportUtils.js';
import CardCanvas from './components/CardCanvas.jsx';
import IndividualForm from './components/IndividualForm.jsx';
import DesignPanel from './components/DesignPanel.jsx';
import BatchManager from './components/BatchManager.jsx';
import SavedLibrary from './components/SavedLibrary.jsx';
import ExportPrintModal from './components/ExportPrintModal.jsx';

const MAX_HISTORY = 40;

function safeLocalGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeLocalSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('individual'); // 'individual' | 'batch' | 'library'
  const [editorSubTab, setEditorSubTab] = useState('design'); // 'details' | 'design'
  const [card, setCard] = useState(() => createDefaultCardData());
  const [design, setDesign] = useState(() => createDefaultDesign());
  const [historyPast, setHistoryPast] = useState([]);
  const [historyFuture, setHistoryFuture] = useState([]);

  const [previewSide, setPreviewSide] = useState('front');
  const [selectedElement, setSelectedElement] = useState('photo');
  const [canvasZoom, setCanvasZoom] = useState(1.15);
  const [showGrid, setShowGrid] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [batchCards, setBatchCards] = useState(() => [
    createDefaultCardData({ id: 'batch_1', profileType: 'student', fullName: 'Ananya Verma', idNumber: 'STU-2026-1001', rollNumber: 'CS-1001', role: 'B.Tech CSE', department: 'School of Engineering' }),
    createDefaultCardData({ id: 'batch_2', profileType: 'student', fullName: 'Rohan Mehta', idNumber: 'STU-2026-1002', rollNumber: 'MG-1002', role: 'BBA Finance', department: 'School of Management' }),
  ]);

  const [savedCards, setSavedCards] = useState([]);
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [uploadedAssets, setUploadedAssets] = useState([]);
  const [backendOnline, setBackendOnline] = useState(false);
  const [toast, setToast] = useState(null);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportInitialScope, setExportInitialScope] = useState('individual');

  const frontPreviewRef = useRef(null);
  const backPreviewRef = useRef(null);
  const designRef = useRef(design);
  const dragStartDesignRef = useRef(null);
  designRef.current = design;

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const applyDesignWithHistory = useCallback((nextDesign) => {
    setHistoryPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), designRef.current]);
    setHistoryFuture([]);
    setDesign(nextDesign);
  }, []);

  const handleCommitHistory = useCallback(() => {
    if (!dragStartDesignRef.current) return;
    const preDrag = dragStartDesignRef.current;
    dragStartDesignRef.current = null;
    setHistoryPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), preDrag]);
    setHistoryFuture([]);
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setHistoryFuture((f) => [designRef.current, ...f.slice(0, MAX_HISTORY - 1)]);
      setDesign(previous);
      return prev.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setHistoryPast((p) => [...p.slice(-(MAX_HISTORY - 1)), designRef.current]);
      setDesign(next);
      return prev.slice(1);
    });
  }, []);

  const handleMoveElement = useCallback((key, coords, options = { recordHistory: true }) => {
    if (options?.recordHistory === false && !dragStartDesignRef.current) {
      dragStartDesignRef.current = designRef.current;
    }

    if (options?.recordHistory !== false) {
      setHistoryPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), designRef.current]);
      setHistoryFuture([]);
    }

    setDesign((prev) => ({
      ...prev,
      elements: {
        ...prev.elements,
        [key]: {
          ...(prev.elements?.[key] || {}),
          ...coords,
        },
      },
    }));
  }, []);

  const syncFromBackend = async () => {
    try {
      await api.health();
      setBackendOnline(true);
      const [cardsRes, tplRes, orgRes, uploadsRes] = await Promise.all([
        api.listCards(),
        api.listTemplates(),
        api.getOrganization().catch(() => ({ organization: null })),
        api.listUploads().catch(() => ({ uploads: [] })),
      ]);
      setSavedCards(cardsRes.cards || []);
      setSavedTemplates(tplRes.templates || []);
      setUploadedAssets(uploadsRes.uploads || []);

      const org = orgRes?.organization;
      if (org && org.orgName) {
        setCard((prev) => ({
          ...prev,
          orgName: org.orgName ?? prev.orgName,
          orgTagline: org.orgTagline ?? prev.orgTagline,
          logo: org.logo ?? prev.logo,
          logoFit: org.logoFit ?? prev.logoFit,
          logoBg: org.logoBg ?? prev.logoBg,
          signature: org.signature ?? prev.signature,
        }));
      }
    } catch {
      setBackendOnline(false);
      const localCards = safeLocalGet('idcraft_cards', []);
      const localTemplates = safeLocalGet('idcraft_templates', []);
      const localOrg = safeLocalGet('idcraft_org', null);
      setSavedCards(localCards);
      setSavedTemplates(localTemplates);
      if (localOrg && localOrg.orgName) {
        setCard((prev) => ({ ...prev, ...localOrg }));
      }
    }
  };

  useEffect(() => {
    syncFromBackend();
  }, []);

  // Keyboard shortcuts: Undo/Redo, Arrow nudge, Escape deselect, Delete hide/remove
  useEffect(() => {
    const onKeyDown = (e) => {
      if (activeTab !== 'individual') return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key === 'Escape') {
        setSelectedElement(null);
        return;
      }

      const currDesign = designRef.current;
      const cfg = selectedElement ? currDesign.elements?.[selectedElement] : null;
      if (!cfg) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (cfg.kind && cfg.kind !== 'builtin') {
          const nextElements = { ...currDesign.elements };
          delete nextElements[selectedElement];
          applyDesignWithHistory({ ...currDesign, elements: nextElements });
          setSelectedElement(null);
          showToast('Deleted custom module.');
        } else {
          handleMoveElement(selectedElement, { visible: false }, { recordHistory: true });
          showToast(`Hidden "${getElementDisplayName(selectedElement, cfg)}".`);
        }
        return;
      }

      if (currDesign.layoutMode === 'freeform' && !cfg.locked && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        handleMoveElement(
          selectedElement,
          {
            x: Math.round(Math.max(-5, Math.min(95, (cfg.x ?? 10) + dx)) * 10) / 10,
            y: Math.round(Math.max(-3, Math.min(95, (cfg.y ?? 10) + dy)) * 10) / 10,
          },
          { recordHistory: true }
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, selectedElement, handleUndo, handleRedo, applyDesignWithHistory, handleMoveElement, showToast]);

  const handleSaveCard = async () => {
    const { id: _discardOldId, ...restCard } = card;
    const payload = { ...restCard, designSnapshot: design };
    if (backendOnline) {
      try {
        const res = await api.saveCard(payload);
        setCard(res.card);
        await syncFromBackend();
        showToast(`Added profile "${res.card.fullName}" to PHP backend.`);
        return;
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
    }

    const withId = { ...payload, id: `local_${Date.now()}` };
    const next = [withId, ...savedCards];
    if (!safeLocalSet('idcraft_cards', next)) {
      showToast('Browser storage is full. Try smaller images.', 'error');
      return;
    }
    setSavedCards(next);
    setCard(withId);
    showToast(`Added profile "${withId.fullName}" locally.`);
  };

  const handleUpdateCard = async () => {
    if (!card.id) {
      await handleSaveCard();
      return;
    }
    const payload = { ...card, designSnapshot: design };

    setBatchCards((prev) => prev.map((b) => (b.id === card.id ? { ...b, ...card } : b)));

    if (backendOnline) {
      try {
        const res = await api.updateCard(card.id, payload);
        setCard(res.card);
        await syncFromBackend();
        showToast(`Updated profile "${res.card.fullName}" in PHP backend.`);
        return;
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
    }

    const exists = savedCards.some((c) => c.id === card.id);
    const next = exists
      ? savedCards.map((c) => (c.id === card.id ? payload : c))
      : [payload, ...savedCards];
    if (!safeLocalSet('idcraft_cards', next)) {
      showToast('Browser storage is full. Try smaller images.', 'error');
      return;
    }
    setSavedCards(next);
    showToast(`Updated profile "${card.fullName}" locally.`);
  };

  const handleNewBlankProfile = () => {
    setCard((prev) =>
      createDefaultCardData({
        profileType: prev.profileType || 'student',
        orgName: prev.orgName,
        orgTagline: prev.orgTagline,
        logo: prev.logo,
        logoFit: prev.logoFit,
        logoBg: prev.logoBg,
        signature: prev.signature,
        backNotes: prev.backNotes,
        backEmergencyContact: prev.backEmergencyContact,
        fullName: '',
        photo: '',
      })
    );
    showToast('Ready to add a new profile (organization & logo preserved).');
  };

  const handleSaveOrganization = async () => {
    const orgPayload = {
      orgName: card.orgName,
      orgTagline: card.orgTagline,
      logo: card.logo,
      logoFit: card.logoFit || 'contain',
      logoBg: card.logoBg || '#ffffff',
      signature: card.signature,
      backNotes: card.backNotes,
      backEmergencyContact: card.backEmergencyContact,
    };
    if (backendOnline) {
      try {
        await api.saveOrganization(orgPayload);
        await syncFromBackend();
        showToast('Organization profile & logo saved as default in PHP backend.');
        return;
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
    }
    if (!safeLocalSet('idcraft_org', orgPayload)) {
      showToast('Browser storage is full. Try smaller images.', 'error');
      return;
    }
    showToast('Organization profile & logo saved locally.');
  };

  const handleSyncOrgToBatch = () => {
    setBatchCards((prev) =>
      prev.map((c) => ({
        ...c,
        orgName: card.orgName,
        orgTagline: card.orgTagline,
        logo: card.logo,
        logoFit: card.logoFit,
        logoBg: card.logoBg,
        signature: card.signature,
        backNotes: card.backNotes,
        backEmergencyContact: card.backEmergencyContact,
      }))
    );
    showToast(`Applied organization & logo to ${batchCards.length} batch cards.`);
  };

  const handleSaveBatch = async () => {
    if (backendOnline) {
      try {
        await api.saveBatchCards(batchCards);
        await syncFromBackend();
        showToast(`Saved ${batchCards.length} batch cards to PHP backend.`);
        return;
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
    }
    if (!safeLocalSet('idcraft_cards', batchCards)) {
      showToast('Browser storage is full. Try smaller images.', 'error');
      return;
    }
    setSavedCards(batchCards);
    showToast(`Saved ${batchCards.length} batch cards locally.`);
  };

  const handleSaveTemplate = async (name) => {
    const tpl = { ...design, name, presetId: `custom_${Date.now()}` };
    if (backendOnline) {
      try {
        await api.saveTemplate(tpl);
        await syncFromBackend();
        showToast(`Template "${name}" saved to PHP backend.`);
        return;
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
    }
    const localTpl = { ...tpl, id: `tpl_${Date.now()}` };
    const next = [localTpl, ...savedTemplates];
    if (!safeLocalSet('idcraft_templates', next)) {
      showToast('Browser storage is full.', 'error');
      return;
    }
    setSavedTemplates(next);
    showToast(`Template "${name}" saved locally.`);
  };

  const handleDeleteCard = async (id) => {
    if (backendOnline) {
      await api.deleteCard(id);
      await syncFromBackend();
    } else {
      const next = savedCards.filter((c) => c.id !== id);
      safeLocalSet('idcraft_cards', next);
      setSavedCards(next);
    }
    showToast('Card deleted.');
  };

  const handleDeleteTemplate = async (id) => {
    if (backendOnline) {
      await api.deleteTemplate(id);
      await syncFromBackend();
    } else {
      const next = savedTemplates.filter((t) => t.id !== id);
      safeLocalSet('idcraft_templates', next);
      setSavedTemplates(next);
    }
    showToast('Template deleted.');
  };

  const openExportModal = (scope = 'individual') => {
    setExportInitialScope(scope);
    setExportModalOpen(true);
  };

  const handleQuickImageDownload = async (ext) => {
    const target = previewSide === 'back' ? backPreviewRef.current : frontPreviewRef.current;
    const slug = (card.idNumber || card.fullName || 'id-card').replace(/[^a-zA-Z0-9_-]/g, '_');
    setIsExporting(true);
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await downloadSingleCardImage(target, `${slug}-${previewSide}`, ext);
      showToast(`Downloaded ${slug}-${previewSide}.${ext}`);
    } finally {
      setIsExporting(false);
    }
  };

  const selectedCfg = selectedElement ? design.elements?.[selectedElement] : null;

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={18} />
          </div>
          <div>
            <h1>ID Craft Studio</h1>
            <span className="brand-sub">Interactive Drag Canvas • React JSX + PHP</span>
          </div>
        </div>

        <nav className="main-nav">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'individual' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('individual')}
          >
            <CreditCard size={16} /> Individual & Design
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'batch' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('batch')}
          >
            <Layers size={16} /> Multiple / Batch ({batchCards.length})
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'library' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('library')}
          >
            <Database size={16} /> Saved Library ({savedCards.length})
          </button>
        </nav>

        <div className="topbar-actions">
          <span className={`status-pill ${backendOnline ? 'online' : 'offline'}`}>
            {backendOnline ? 'PHP API Online' : 'Local Mode'}
          </span>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={() => openExportModal(activeTab === 'batch' ? 'selected' : 'individual')}
          >
            <Printer size={15} /> Print / PDF / Images
          </button>
        </div>
      </header>

      {toast && (
        <div className={`toast-banner no-print ${toast.type === 'error' ? 'is-error' : ''}`}>
          {toast.message}
        </div>
      )}

      <main className="workspace-main no-print">
        {activeTab === 'individual' && (
          <div className="studio-layout">
            <section className="editor-column">
              <div className="subtab-bar">
                <button
                  type="button"
                  className={`subtab-btn ${editorSubTab === 'details' ? 'is-active' : ''}`}
                  onClick={() => setEditorSubTab('details')}
                >
                  <CreditCard size={15} /> Card Details & QR
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${editorSubTab === 'design' ? 'is-active' : ''}`}
                  onClick={() => setEditorSubTab('design')}
                >
                  <Palette size={15} /> Modules & Design
                </button>
              </div>

              <div className="editor-scroll">
                {editorSubTab === 'details' ? (
                  <IndividualForm
                    card={card}
                    onChange={setCard}
                    onSaveCard={handleSaveCard}
                    onUpdateCard={handleUpdateCard}
                    onNewBlankProfile={handleNewBlankProfile}
                    onSaveOrganization={handleSaveOrganization}
                    onSyncOrgToBatch={handleSyncOrgToBatch}
                    uploadedAssets={uploadedAssets}
                    backendOnline={backendOnline}
                  />
                ) : (
                  <DesignPanel
                    design={design}
                    onChange={applyDesignWithHistory}
                    selectedElement={selectedElement}
                    onSelectElement={(el) => setSelectedElement(el)}
                    previewSide={previewSide}
                    onSaveTemplate={handleSaveTemplate}
                  />
                )}
              </div>
            </section>

            <section className="preview-column">
              <div className="preview-toolbar">
                <div className="inline-actions">
                  <button
                    type="button"
                    className={`btn btn-sm ${previewSide === 'front' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setPreviewSide('front')}
                  >
                    Front Side
                  </button>
                  {design.showBackSide && (
                    <button
                      type="button"
                      className={`btn btn-sm ${previewSide === 'back' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setPreviewSide('back')}
                    >
                      <FlipHorizontal size={14} /> Back Side
                    </button>
                  )}

                  <span className="toolbar-divider" />

                  <button
                    type="button"
                    className={`btn btn-xs ${design.layoutMode === 'freeform' ? 'btn-accent' : 'btn-outline'}`}
                    onClick={() =>
                      applyDesignWithHistory({
                        ...design,
                        layoutMode: design.layoutMode === 'freeform' ? 'structured' : 'freeform',
                      })
                    }
                    title="Toggle Freeform Drag Mode vs Structured Auto-Layout"
                  >
                    <Move size={13} />
                    {design.layoutMode === 'freeform' ? 'Freeform Drag ON' : 'Auto-Layout'}
                  </button>

                  <button
                    type="button"
                    className="icon-btn"
                    disabled={historyPast.length === 0}
                    onClick={handleUndo}
                    title="Undo (Ctrl+Z)"
                  >
                    <Undo2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={historyFuture.length === 0}
                    onClick={handleRedo}
                    title="Redo (Ctrl+Y)"
                  >
                    <Redo2 size={14} />
                  </button>

                  <button
                    type="button"
                    className={`icon-btn ${showGrid ? 'is-toggled' : ''}`}
                    onClick={() => setShowGrid((g) => !g)}
                    title="Toggle Alignment Grid"
                  >
                    <Grid3x3 size={14} />
                  </button>
                  <button
                    type="button"
                    className={`icon-btn ${design.snapToGrid !== false ? 'is-toggled' : ''}`}
                    onClick={() => applyDesignWithHistory({ ...design, snapToGrid: design.snapToGrid === false })}
                    title="Toggle Smart Magnetic Snapping"
                  >
                    <Magnet size={14} />
                  </button>
                  <select
                    className="compact-select"
                    value={canvasZoom}
                    onChange={(e) => setCanvasZoom(Number(e.target.value))}
                    title="Canvas Zoom"
                  >
                    <option value={0.9}>90%</option>
                    <option value={1}>100%</option>
                    <option value={1.15}>115%</option>
                    <option value={1.35}>135%</option>
                  </select>
                </div>

                <div className="inline-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => handleQuickImageDownload('png')}
                  >
                    <Download size={13} /> PNG
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => handleQuickImageDownload('jpg')}
                  >
                    JPG
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => handleQuickImageDownload('svg')}
                  >
                    SVG
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={() => openExportModal('individual')}
                  >
                    All Formats / PDF / Print
                  </button>
                </div>
              </div>

              {selectedCfg && (
                <div className="selected-context-bar">
                  <div className="context-bar-info">
                    <span className="context-pill">{(selectedCfg.side || 'front').toUpperCase()}</span>
                    <strong>{getElementDisplayName(selectedElement, selectedCfg)}</strong>
                    <span className="context-coords">
                      X: {selectedCfg.x ?? 0}% • Y: {selectedCfg.y ?? 0}% • W: {selectedCfg.width ?? 40}% • {selectedCfg.rotation ?? 0}°
                    </span>
                  </div>
                  <div className="inline-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() =>
                        handleMoveElement(selectedElement, {
                          x: Math.round((50 - (selectedCfg.width || 40) / 2) * 10) / 10,
                        })
                      }
                      title="Center Horizontally"
                    >
                      <AlignCenterHorizontal size={13} /> Center
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() =>
                        handleMoveElement(selectedElement, { locked: !selectedCfg.locked })
                      }
                      title={selectedCfg.locked ? 'Unlock' : 'Lock'}
                    >
                      {selectedCfg.locked ? <Unlock size={13} /> : <Lock size={13} />}
                      {selectedCfg.locked ? 'Unlock' : 'Lock'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => handleMoveElement(selectedElement, { visible: false })}
                      title="Hide module"
                    >
                      <EyeOff size={13} /> Hide
                    </button>
                    {selectedCfg.kind && selectedCfg.kind !== 'builtin' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-xs danger-text"
                        onClick={() => {
                          const next = { ...design.elements };
                          delete next[selectedElement];
                          applyDesignWithHistory({ ...design, elements: next });
                          setSelectedElement(null);
                        }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="preview-stage">
                <div className="stage-cards-row">
                  <div className={`stage-card-box ${previewSide === 'front' ? 'is-focused' : 'is-secondary'}`}>
                    <span className="stage-side-label">FRONT ({design.widthMm}×{design.heightMm}mm)</span>
                    <CardCanvas
                      card={card}
                      design={design}
                      side="front"
                      scale={canvasZoom}
                      interactive
                      hideOverlays={isExporting}
                      showGrid={showGrid}
                      selectedElement={selectedElement}
                      onSelectElement={(el) => {
                        setSelectedElement(el);
                        if (el) {
                          setPreviewSide('front');
                          setEditorSubTab('design');
                        }
                      }}
                      onMoveElement={handleMoveElement}
                      onCommitHistory={handleCommitHistory}
                      onQuickEditCard={(field, value) => setCard((prev) => ({ ...prev, [field]: value }))}
                      onAutoSwitchFreeform={() => {
                        applyDesignWithHistory({ ...design, layoutMode: 'freeform' });
                        showToast('Switched to Freeform Drag Mode — drag any module freely!');
                      }}
                      cardRef={frontPreviewRef}
                    />
                  </div>

                  {design.showBackSide && (
                    <div className={`stage-card-box ${previewSide === 'back' ? 'is-focused' : 'is-secondary'}`}>
                      <span className="stage-side-label">BACK</span>
                      <CardCanvas
                        card={card}
                        design={design}
                        side="back"
                        scale={canvasZoom}
                        interactive
                        hideOverlays={isExporting}
                        showGrid={showGrid}
                        selectedElement={selectedElement}
                        onSelectElement={(el) => {
                          setSelectedElement(el);
                          if (el) {
                            setPreviewSide('back');
                            setEditorSubTab('design');
                          }
                        }}
                        onMoveElement={handleMoveElement}
                        onCommitHistory={handleCommitHistory}
                        onQuickEditCard={(field, value) => setCard((prev) => ({ ...prev, [field]: value }))}
                        onAutoSwitchFreeform={() => {
                          applyDesignWithHistory({ ...design, layoutMode: 'freeform' });
                          showToast('Switched to Freeform Drag Mode — drag any module freely!');
                        }}
                        cardRef={backPreviewRef}
                      />
                    </div>
                  )}
                </div>
                <p className="stage-hint">
                  {design.layoutMode === 'freeform'
                    ? 'Freeform Active: Drag modules with cursor, resize via handles, rotate with top knob, double-click text to edit, or use Arrow keys to nudge.'
                    : 'Auto-Layout Active: Click or drag any module to switch to Freeform and place it anywhere.'}
                </p>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'batch' && (
          <BatchManager
            batchCards={batchCards}
            onChangeBatch={setBatchCards}
            activeCard={card}
            design={design}
            onEditInIndividual={(item) => {
              setCard(item);
              setActiveTab('individual');
            }}
            onSaveBatchToBackend={handleSaveBatch}
            onOpenExport={() => openExportModal('selected')}
          />
        )}

        {activeTab === 'library' && (
          <SavedLibrary
            savedCards={savedCards}
            savedTemplates={savedTemplates}
            backendOnline={backendOnline}
            onRefresh={syncFromBackend}
            onLoadCard={(loaded) => {
              const { designSnapshot, ...rest } = loaded;
              setCard(rest);
              if (designSnapshot) {
                applyDesignWithHistory(normalizeDesign(designSnapshot));
              }
              setActiveTab('individual');
              showToast(`Loaded ${loaded.fullName}`);
            }}
            onDeleteCard={handleDeleteCard}
            onLoadTemplate={(tpl) => {
              applyDesignWithHistory(normalizeDesign(tpl));
              setActiveTab('individual');
              setEditorSubTab('design');
              showToast(`Applied template "${tpl.name}"`);
            }}
            onDeleteTemplate={handleDeleteTemplate}
          />
        )}
      </main>

      <ExportPrintModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        individualCard={card}
        batchCards={batchCards}
        design={design}
        initialScope={exportInitialScope}
      />
    </div>
  );
}
