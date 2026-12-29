import React, { useState } from 'react';
import { Plus, Upload, Download, Trash2, CheckSquare, Square, Copy, Save } from 'lucide-react';
import { createDefaultCardData } from '../config/cardSchema.js';
import { downloadSampleCsv, parseCsvToCards } from '../utils/csvUtils.js';
import CardCanvas from './CardCanvas.jsx';

export default function BatchManager({
  batchCards,
  onChangeBatch,
  activeCard,
  design,
  onEditInIndividual,
  onSaveBatchToBackend,
  onOpenExport,
}) {
  const [csvPaste, setCsvPaste] = useState('');
  const [csvError, setCsvError] = useState('');

  const selectedCount = batchCards.filter((c) => c.selected !== false).length;

  const addRow = () => {
    const newItem = createDefaultCardData({
      profileType: activeCard.profileType || 'student',
      orgName: activeCard.orgName,
      orgTagline: activeCard.orgTagline,
      logo: activeCard.logo,
      logoFit: activeCard.logoFit,
      logoBg: activeCard.logoBg,
      signature: activeCard.signature,
      qrMode: activeCard.qrMode,
      qrTemplate: activeCard.qrTemplate,
      id: `batch_${Date.now()}`,
      fullName: `Student ${batchCards.length + 1}`,
      selected: true,
    });
    onChangeBatch([...batchCards, newItem]);
  };

  const duplicateCurrentToBatch = () => {
    onChangeBatch([
      ...batchCards,
      {
        ...structuredClone(activeCard),
        id: `batch_${Date.now()}`,
        selected: true,
      },
    ]);
  };

  const updateRow = (idx, field, value) => {
    onChangeBatch(batchCards.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  };

  const removeRow = (idx) => {
    onChangeBatch(batchCards.filter((_, i) => i !== idx));
  };

  const toggleAll = (flag) => {
    onChangeBatch(batchCards.map((c) => ({ ...c, selected: flag })));
  };

  const applyBrandingToAll = () => {
    onChangeBatch(
      batchCards.map((c) => ({
        ...c,
        orgName: activeCard.orgName,
        orgTagline: activeCard.orgTagline,
        logo: activeCard.logo,
        logoFit: activeCard.logoFit,
        logoBg: activeCard.logoBg,
        signature: activeCard.signature,
        qrMode: activeCard.qrMode,
        qrTemplate: activeCard.qrTemplate,
        backNotes: activeCard.backNotes,
        backEmergencyContact: activeCard.backEmergencyContact,
      }))
    );
  };

  const handleCsvFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setCsvError('');
        const imported = parseCsvToCards(String(reader.result), {
          orgName: activeCard.orgName,
          orgTagline: activeCard.orgTagline,
          logo: activeCard.logo,
          signature: activeCard.signature,
        });
        onChangeBatch([...batchCards, ...imported]);
      } catch (err) {
        setCsvError(err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleParsePaste = () => {
    try {
      setCsvError('');
      const imported = parseCsvToCards(csvPaste, {
        orgName: activeCard.orgName,
        orgTagline: activeCard.orgTagline,
        logo: activeCard.logo,
        signature: activeCard.signature,
      });
      onChangeBatch([...batchCards, ...imported]);
      setCsvPaste('');
    } catch (err) {
      setCsvError(err.message);
    }
  };

  const handlePhotoCell = (idx, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateRow(idx, 'photo', String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="batch-workspace">
      <div className="batch-toolbar">
        <div className="batch-toolbar-left">
          <h2>Multiple / Batch ID Card Generator</h2>
          <span className="pill-badge">{selectedCount} of {batchCards.length} selected</span>
        </div>
        <div className="batch-toolbar-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={addRow}>
            <Plus size={14} /> Add Card
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={duplicateCurrentToBatch}>
            <Copy size={14} /> Add Current Individual
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={applyBrandingToAll}>
            Sync Org & Logo to All
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onSaveBatchToBackend}>
            <Save size={14} /> Save Batch to PHP
          </button>
          <button type="button" className="btn btn-accent btn-sm" onClick={() => onOpenExport('batch')}>
            Print / Export ({selectedCount})
          </button>
        </div>
      </div>

      <div className="batch-import-card">
        <div className="section-head">
          <h3>Bulk CSV Import</h3>
          <div className="inline-actions">
            <button type="button" className="btn btn-outline btn-xs" onClick={downloadSampleCsv}>
              <Download size={13} /> Sample CSV
            </button>
            <label className="btn btn-primary btn-xs upload-label">
              <Upload size={13} /> Upload CSV File
              <input type="file" accept=".csv,text/csv" hidden onChange={(e) => handleCsvFile(e.target.files?.[0])} />
            </label>
          </div>
        </div>
        <div className="csv-paste-row">
          <textarea
            rows={2}
            value={csvPaste}
            onChange={(e) => setCsvPaste(e.target.value)}
            placeholder="Or paste CSV rows here (with header row: fullName,role,department,idNumber,email,phone...)"
          />
          <button type="button" className="btn btn-outline btn-sm" onClick={handleParsePaste} disabled={!csvPaste.trim()}>
            Import Pasted CSV
          </button>
        </div>
        {csvError && <div className="error-text">{csvError}</div>}
      </div>

      <div className="batch-selection-bar">
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleAll(true)}>
          <CheckSquare size={14} /> Select All
        </button>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleAll(false)}>
          <Square size={14} /> Deselect All
        </button>
      </div>

      <div className="batch-table-wrap">
        <table className="batch-table">
          <thead>
            <tr>
              <th>Use</th>
              <th>Photo</th>
              <th>Type</th>
              <th>Full Name</th>
              <th>Course / Role</th>
              <th>Dept / Faculty</th>
              <th>ID Number</th>
              <th>Roll No</th>
              <th>Semester / Sec</th>
              <th>Phone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {batchCards.map((item, idx) => (
              <tr key={item.id || idx} className={item.selected === false ? 'is-muted-row' : ''}>
                <td>
                  <input
                    type="checkbox"
                    checked={item.selected !== false}
                    onChange={(e) => updateRow(idx, 'selected', e.target.checked)}
                  />
                </td>
                <td>
                  <label className="mini-photo-btn" title="Add / update profile photo">
                    {item.photo ? <img src={item.photo} alt="" /> : <Upload size={13} />}
                    <input type="file" accept="image/*" hidden onChange={(e) => handlePhotoCell(idx, e.target.files?.[0])} />
                  </label>
                </td>
                <td>
                  <select
                    value={item.profileType || 'student'}
                    onChange={(e) => updateRow(idx, 'profileType', e.target.value)}
                  >
                    <option value="student">Student</option>
                    <option value="employee">Staff</option>
                    <option value="visitor">Visitor</option>
                  </select>
                </td>
                <td>
                  <input value={item.fullName || ''} onChange={(e) => updateRow(idx, 'fullName', e.target.value)} />
                </td>
                <td>
                  <input value={item.role || ''} onChange={(e) => updateRow(idx, 'role', e.target.value)} />
                </td>
                <td>
                  <input value={item.department || ''} onChange={(e) => updateRow(idx, 'department', e.target.value)} />
                </td>
                <td>
                  <input value={item.idNumber || ''} onChange={(e) => updateRow(idx, 'idNumber', e.target.value)} />
                </td>
                <td>
                  <input value={item.rollNumber || ''} onChange={(e) => updateRow(idx, 'rollNumber', e.target.value)} />
                </td>
                <td>
                  <input value={item.semester || ''} onChange={(e) => updateRow(idx, 'semester', e.target.value)} />
                </td>
                <td>
                  <input value={item.phone || ''} onChange={(e) => updateRow(idx, 'phone', e.target.value)} />
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => onEditInIndividual(item)}
                    >
                      Update Profile
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => removeRow(idx)}
                      title="Delete row"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="batch-preview-section">
        <h3>Live Batch Card Previews</h3>
        <div className="batch-preview-grid">
          {batchCards.map((item, idx) => (
            <div key={item.id || idx} className={`batch-card-tile ${item.selected === false ? 'is-unselected' : ''}`}>
              <CardCanvas card={item} design={design} side="front" scale={0.72} />
              <div className="tile-caption">
                <span>{item.fullName}</span>
                <small>{item.idNumber}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
