import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Printer, FileText, Image as ImageIcon, X, Check } from 'lucide-react';
import { IMAGE_EXPORT_VARIANTS } from '../config/cardSchema.js';
import {
  downloadBatchImagesZip,
  downloadCardsPdf,
  downloadSingleCardImage,
} from '../utils/exportUtils.js';
import CardCanvas from './CardCanvas.jsx';

export default function ExportPrintModal({
  isOpen,
  onClose,
  individualCard,
  batchCards,
  design,
  initialScope = 'individual',
}) {
  const [scope, setScope] = useState(initialScope); // 'individual' | 'selected' | 'all'
  const [sideMode, setSideMode] = useState(design.showBackSide ? 'both' : 'front'); // 'front' | 'back' | 'both'
  const [imageFormat, setImageFormat] = useState('png');
  const [pdfMode, setPdfMode] = useState('sheet'); // 'sheet' | 'single-card-pages'
  const [pageFormat, setPageFormat] = useState('a4');
  const [showCutMarks, setShowCutMarks] = useState(true);
  const [busyMessage, setBusyMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setScope(initialScope);
      if (!design.showBackSide && sideMode !== 'front') {
        setSideMode('front');
      }
    }
  }, [isOpen, initialScope, design.showBackSide, sideMode]);

  const itemRefs = useRef([]);

  const cardsToOutput = useMemo(() => {
    if (scope === 'individual') return [individualCard];
    if (scope === 'selected') {
      const picked = batchCards.filter((c) => c.selected !== false);
      return picked.length > 0 ? picked : [individualCard];
    }
    return batchCards.length > 0 ? batchCards : [individualCard];
  }, [scope, individualCard, batchCards]);

  const renderEntries = useMemo(() => {
    const list = [];
    cardsToOutput.forEach((card, idx) => {
      const slug = (card.idNumber || card.fullName || `card-${idx + 1}`)
        .replace(/[^a-zA-Z0-9_-]/g, '_');
      if (sideMode === 'front' || sideMode === 'both') {
        list.push({ key: `${slug}-front-${idx}`, card, side: 'front', filename: `${slug}-front` });
      }
      if ((sideMode === 'back' || sideMode === 'both') && design.showBackSide) {
        list.push({ key: `${slug}-back-${idx}`, card, side: 'back', filename: `${slug}-back` });
      }
    });
    return list;
  }, [cardsToOutput, sideMode, design.showBackSide]);

  if (!isOpen) return null;

  const collectMountedEntries = () =>
    renderEntries
      .map((entry, idx) => ({
        ...entry,
        element: itemRefs.current[idx],
      }))
      .filter((e) => Boolean(e.element));

  const handleDownloadImages = async () => {
    const entries = collectMountedEntries();
    if (!entries.length) return;

    try {
      setBusyMessage(`Rendering ${entries.length} ${imageFormat.toUpperCase()} file(s)...`);
      if (entries.length === 1) {
        await downloadSingleCardImage(entries[0].element, entries[0].filename, imageFormat);
      } else {
        await downloadBatchImagesZip(entries, imageFormat, (done, total) => {
          setBusyMessage(`Rendering ${done}/${total} ${imageFormat.toUpperCase()} images...`);
        });
      }
    } finally {
      setBusyMessage('');
    }
  };

  const handleDownloadPdf = async () => {
    const entries = collectMountedEntries();
    if (!entries.length) return;

    try {
      setBusyMessage('Building high-resolution PDF...');
      await downloadCardsPdf({
        entries,
        widthMm: design.widthMm || 54,
        heightMm: design.heightMm || 85.6,
        mode: pdfMode,
        pageFormat,
        onProgress: (done, total) => {
          setBusyMessage(`Embedding card ${done}/${total} into PDF...`);
        },
      });
    } finally {
      setBusyMessage('');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-window export-modal">
        <div className="modal-header no-print">
          <div>
            <h2>Print & Export Studio</h2>
            <p className="muted-hint">
              Print individual or multiple cards, download PDF sheets, or export any image format.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="export-controls no-print">
          <div className="export-control-group">
            <label className="field">
              <span>1. Which Cards?</span>
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="individual">Current Individual Card (1)</option>
                <option value="selected">Selected Batch Cards ({batchCards.filter((c) => c.selected !== false).length})</option>
                <option value="all">All Batch Cards ({batchCards.length})</option>
              </select>
            </label>

            <label className="field">
              <span>2. Card Sides</span>
              <select value={sideMode} onChange={(e) => setSideMode(e.target.value)}>
                <option value="front">Front Side Only</option>
                {design.showBackSide && <option value="back">Back Side Only</option>}
                {design.showBackSide && <option value="both">Both Front & Back</option>}
              </select>
            </label>

            <label className="field">
              <span>3. PDF Layout</span>
              <select value={pdfMode} onChange={(e) => setPdfMode(e.target.value)}>
                <option value="sheet">Multi-Card Sheet ({pageFormat.toUpperCase()})</option>
                <option value="single-card-pages">Exact Card-Sized Pages</option>
              </select>
            </label>

            <label className="field">
              <span>4. Paper Size</span>
              <select value={pageFormat} onChange={(e) => setPageFormat(e.target.value)}>
                <option value="a4">A4 Sheet</option>
                <option value="letter">US Letter</option>
              </select>
            </label>
          </div>

          <div className="export-variant-row">
            <span className="variant-title">Image Variant Extension:</span>
            <div className="variant-pills">
              {IMAGE_EXPORT_VARIANTS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`variant-pill ${imageFormat === v.id ? 'is-active' : ''}`}
                  onClick={() => setImageFormat(v.id)}
                  title={v.description}
                >
                  {imageFormat === v.id && <Check size={12} />}
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="export-action-bar">
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={showCutMarks}
                onChange={(e) => setShowCutMarks(e.target.checked)}
              />
              <span>Show Print Crop Borders</span>
            </label>

            <div className="inline-actions">
              <button type="button" className="btn btn-outline" onClick={handleDownloadImages} disabled={Boolean(busyMessage)}>
                <ImageIcon size={16} />
                <span>
                  Download {renderEntries.length > 1 ? `ZIP (${imageFormat.toUpperCase()})` : imageFormat.toUpperCase()}
                </span>
              </button>
              <button type="button" className="btn btn-primary" onClick={handleDownloadPdf} disabled={Boolean(busyMessage)}>
                <FileText size={16} />
                <span>Download PDF</span>
              </button>
              <button type="button" className="btn btn-accent" onClick={handlePrint} disabled={Boolean(busyMessage)}>
                <Printer size={16} />
                <span>Print ({renderEntries.length})</span>
              </button>
            </div>
          </div>

          {busyMessage && <div className="info-banner">{busyMessage}</div>}
        </div>

        <div className={`print-sheet-preview ${showCutMarks ? 'with-cut-marks' : ''}`}>
          {renderEntries.map((entry, idx) => (
            <div key={entry.key} className="print-card-cell">
              <CardCanvas
                card={entry.card}
                design={design}
                side={entry.side}
                scale={1}
                cardRef={(el) => {
                  itemRefs.current[idx] = el;
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
