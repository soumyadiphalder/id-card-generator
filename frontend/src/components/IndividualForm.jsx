import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Upload,
  RefreshCw,
  QrCode,
  X,
  Building2,
  GraduationCap,
  Briefcase,
  UserCheck,
  Save,
  UserPlus,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import { api } from '../services/api.js';
import { buildQrPayload } from '../utils/qrUtils.js';

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function IndividualForm({
  card,
  onChange,
  onSaveCard,
  onUpdateCard,
  onNewBlankProfile,
  onSaveOrganization,
  onSyncOrgToBatch,
  uploadedAssets = [],
  backendOnline,
}) {
  const [showLogoGallery, setShowLogoGallery] = useState(false);
  const [showPhotoGallery, setShowPhotoGallery] = useState(false);

  const isStudent = (card.profileType || 'student') === 'student';
  const isEditingExisting = Boolean(card.id);

  const updateField = (field, value) => {
    onChange({ ...card, [field]: value });
  };

  const handleProfileTypeSwitch = (nextType) => {
    const patch = { profileType: nextType };
    if (nextType === 'student' && (!card.orgTagline || card.orgTagline === 'OFFICIAL IDENTITY PASS')) {
      patch.orgTagline = 'STUDENT IDENTITY CARD';
    } else if (nextType === 'employee' && card.orgTagline === 'STUDENT IDENTITY CARD') {
      patch.orgTagline = 'OFFICIAL IDENTITY PASS';
    } else if (nextType === 'visitor') {
      patch.orgTagline = 'VISITOR ACCESS PASS';
    }
    onChange({ ...card, ...patch });
  };

  const handleImagePick = async (field, file) => {
    if (!file) return;
    const localUrl = await readAsDataUrl(file);
    updateField(field, localUrl);

    if (backendOnline) {
      try {
        const res = await api.uploadImage(file);
        if (res.url) {
          updateField(field, res.url);
        }
      } catch {
        // Keep DataURL if upload fails so export & preview still work cleanly
      }
    }
  };

  const regenerateId = () => {
    const code = Math.floor(1000 + Math.random() * 9000);
    const prefix = isStudent ? 'STU' : card.profileType === 'visitor' ? 'VIS' : 'EMP';
    updateField('idNumber', `${prefix}-2026-${code}`);
  };

  const addCustomField = () => {
    const next = [
      ...(card.customFields || []),
      { key: `field_${Date.now()}`, label: 'Custom Label', value: '' },
    ];
    updateField('customFields', next);
  };

  const updateCustomField = (index, prop, value) => {
    const next = (card.customFields || []).map((item, i) =>
      i === index ? { ...item, [prop]: value } : item
    );
    updateField('customFields', next);
  };

  const removeCustomField = (index) => {
    const next = (card.customFields || []).filter((_, i) => i !== index);
    updateField('customFields', next);
  };

  return (
    <div className="panel-stack">
      {/* Profile Add / Update Status Bar */}
      <div className={`profile-mode-bar ${isEditingExisting ? 'is-update-mode' : ''}`}>
        <div className="profile-mode-info">
          <span className="profile-mode-badge">
            {isEditingExisting ? `Updating Profile • ${card.idNumber || card.id}` : 'Adding New Profile'}
          </span>
          <div className="profile-type-pills">
            {[
              { id: 'student', label: 'Student', Icon: GraduationCap },
              { id: 'employee', label: 'Staff / Employee', Icon: Briefcase },
              { id: 'visitor', label: 'Visitor', Icon: UserCheck },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`type-pill ${(card.profileType || 'student') === id ? 'is-active' : ''}`}
                onClick={() => handleProfileTypeSwitch(id)}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="profile-mode-actions">
          <button type="button" className="btn btn-outline btn-xs" onClick={onNewBlankProfile}>
            <UserPlus size={13} /> New Profile
          </button>
          {isEditingExisting && (
            <button type="button" className="btn btn-accent btn-xs" onClick={onUpdateCard}>
              <CheckCircle2 size={13} /> Update Profile
            </button>
          )}
          <button type="button" className="btn btn-primary btn-xs" onClick={onSaveCard}>
            <Save size={13} /> {isEditingExisting ? 'Save as New' : 'Add & Save Profile'}
          </button>
        </div>
      </div>

      {/* Organization Profile & Logo Add/Update Section */}
      <div className="panel-section">
        <div className="section-head">
          <h3><Building2 size={15} /> Organization & Logo (Add / Update)</h3>
          <div className="inline-actions">
            <button type="button" className="btn btn-outline btn-xs" onClick={onSyncOrgToBatch}>
              Apply to All Batch
            </button>
            <button type="button" className="btn btn-primary btn-xs" onClick={onSaveOrganization}>
              <Save size={12} /> Save Org Default
            </button>
          </div>
        </div>

        <div className="asset-editor-card">
          <div className="asset-thumb-box" style={{ backgroundColor: card.logoBg || '#ffffff' }}>
            {card.logo ? (
              <img
                src={card.logo}
                alt="Organization Logo"
                style={{ objectFit: card.logoFit || 'contain' }}
              />
            ) : (
              <span className="asset-thumb-empty">No Logo</span>
            )}
          </div>

          <div className="asset-editor-controls">
            <div className="inline-actions">
              <label className="btn btn-primary btn-xs upload-label">
                <Upload size={13} />
                <span>{card.logo ? 'Update Logo' : 'Add Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleImagePick('logo', e.target.files?.[0])}
                />
              </label>
              {uploadedAssets.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => setShowLogoGallery((v) => !v)}
                >
                  <ImageIcon size={13} /> Recent ({uploadedAssets.length})
                </button>
              )}
              {card.logo && (
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => updateField('logo', '')}
                >
                  <X size={13} /> Remove
                </button>
              )}
            </div>

            <div className="form-grid-2">
              <label className="field">
                <span>Logo Image URL</span>
                <input
                  type="text"
                  value={card.logo && !card.logo.startsWith('data:') ? card.logo : ''}
                  onChange={(e) => updateField('logo', e.target.value)}
                  placeholder="https://... or /uploads/..."
                />
              </label>
              <div className="form-grid-2">
                <label className="field">
                  <span>Logo Fit</span>
                  <select value={card.logoFit || 'contain'} onChange={(e) => updateField('logoFit', e.target.value)}>
                    <option value="contain">Contain</option>
                    <option value="cover">Cover</option>
                  </select>
                </label>
                <label className="field">
                  <span>Logo BG</span>
                  <input
                    type="color"
                    value={card.logoBg || '#ffffff'}
                    onChange={(e) => updateField('logoBg', e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {showLogoGallery && uploadedAssets.length > 0 && (
          <div className="asset-picker-strip">
            {uploadedAssets.slice(0, 8).map((asset) => (
              <button
                key={asset.filename}
                type="button"
                className="asset-picker-item"
                onClick={() => {
                  updateField('logo', asset.url);
                  setShowLogoGallery(false);
                }}
                title={asset.filename}
              >
                <img src={asset.url} alt={asset.filename} />
              </button>
            ))}
          </div>
        )}

        <div className="form-grid-2">
          <label className="field">
            <span>{isStudent ? 'School / College / Organization Name' : 'Organization Name'}</span>
            <input
              type="text"
              value={card.orgName || ''}
              onChange={(e) => updateField('orgName', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Card Header Tagline</span>
            <input
              type="text"
              value={card.orgTagline || ''}
              onChange={(e) => updateField('orgTagline', e.target.value)}
            />
          </label>
        </div>
      </div>

      {/* Student / Member Profile Photo & Details Section */}
      <div className="panel-section">
        <div className="section-head">
          <h3>
            {isStudent ? <GraduationCap size={15} /> : <Briefcase size={15} />}
            {isStudent ? 'Student Profile & Photo (Add / Update)' : 'Member Profile & Photo (Add / Update)'}
          </h3>
        </div>

        <div className="asset-editor-card">
          <div className="asset-thumb-box is-portrait-thumb">
            {card.photo ? (
              <img
                src={card.photo}
                alt={card.fullName || 'Profile'}
                style={{
                  transform: `scale(${(card.photoZoom || 100) / 100})`,
                  objectPosition: `50% ${card.photoOffsetY ?? 50}%`,
                }}
              />
            ) : (
              <span className="asset-thumb-empty">No Photo</span>
            )}
          </div>

          <div className="asset-editor-controls">
            <div className="inline-actions">
              <label className="btn btn-primary btn-xs upload-label">
                <Upload size={13} />
                <span>{card.photo ? 'Update Photo' : 'Add Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleImagePick('photo', e.target.files?.[0])}
                />
              </label>
              {uploadedAssets.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => setShowPhotoGallery((v) => !v)}
                >
                  <ImageIcon size={13} /> Recent
                </button>
              )}
              {card.photo && (
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => updateField('photo', '')}
                >
                  <X size={13} /> Remove
                </button>
              )}
            </div>

            <div className="form-grid-2">
              <label className="field">
                <span>Photo Zoom ({card.photoZoom || 100}%)</span>
                <input
                  type="range"
                  min="100"
                  max="180"
                  value={card.photoZoom || 100}
                  onChange={(e) => updateField('photoZoom', Number(e.target.value))}
                />
              </label>
              <label className="field">
                <span>Vertical Focus ({card.photoOffsetY ?? 50}%)</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={card.photoOffsetY ?? 50}
                  onChange={(e) => updateField('photoOffsetY', Number(e.target.value))}
                />
              </label>
            </div>
          </div>
        </div>

        {showPhotoGallery && uploadedAssets.length > 0 && (
          <div className="asset-picker-strip">
            {uploadedAssets.slice(0, 8).map((asset) => (
              <button
                key={asset.filename}
                type="button"
                className="asset-picker-item"
                onClick={() => {
                  updateField('photo', asset.url);
                  setShowPhotoGallery(false);
                }}
                title={asset.filename}
              >
                <img src={asset.url} alt={asset.filename} />
              </button>
            ))}
          </div>
        )}

        <div className="form-grid-2">
          <label className="field">
            <span>{isStudent ? 'Student Full Name' : 'Full Name'}</span>
            <input
              type="text"
              value={card.fullName || ''}
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder={isStudent ? 'e.g. Ananya Verma' : 'e.g. Aarav Sharma'}
            />
          </label>
          <label className="field">
            <span>{isStudent ? 'Student ID Number' : 'ID Number'}</span>
            <div className="input-with-action">
              <input
                type="text"
                value={card.idNumber || ''}
                onChange={(e) => updateField('idNumber', e.target.value)}
              />
              <button type="button" className="icon-btn" title="Generate ID" onClick={regenerateId}>
                <RefreshCw size={14} />
              </button>
            </div>
          </label>

          <label className="field">
            <span>{isStudent ? 'Course / Program / Class' : 'Role / Designation'}</span>
            <input
              type="text"
              value={card.role || ''}
              onChange={(e) => updateField('role', e.target.value)}
              placeholder={isStudent ? 'e.g. B.Tech Computer Science' : 'e.g. Senior Engineer'}
            />
          </label>
          <label className="field">
            <span>{isStudent ? 'Department / Faculty' : 'Department'}</span>
            <input
              type="text"
              value={card.department || ''}
              onChange={(e) => updateField('department', e.target.value)}
              placeholder={isStudent ? 'e.g. School of Engineering' : 'e.g. Engineering'}
            />
          </label>

          {isStudent && (
            <>
              <label className="field">
                <span>Roll Number / Enrollment No</span>
                <input
                  type="text"
                  value={card.rollNumber || ''}
                  onChange={(e) => updateField('rollNumber', e.target.value)}
                  placeholder="e.g. CS-2026-042"
                />
              </label>
              <label className="field">
                <span>Academic Session / Batch</span>
                <input
                  type="text"
                  value={card.academicYear || ''}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                  placeholder="e.g. 2026–2030"
                />
              </label>
              <label className="field">
                <span>Semester / Year / Grade</span>
                <input
                  type="text"
                  value={card.semester || ''}
                  onChange={(e) => updateField('semester', e.target.value)}
                  placeholder="e.g. Sem IV / Grade 10"
                />
              </label>
              <label className="field">
                <span>Section / Division</span>
                <input
                  type="text"
                  value={card.section || ''}
                  onChange={(e) => updateField('section', e.target.value)}
                  placeholder="e.g. Sec A"
                />
              </label>
              <label className="field">
                <span>Date of Birth</span>
                <input
                  type="date"
                  value={card.dob || ''}
                  onChange={(e) => updateField('dob', e.target.value)}
                />
              </label>
              <label className="field">
                <span>Parent / Guardian Phone</span>
                <input
                  type="text"
                  value={card.guardianPhone || ''}
                  onChange={(e) => updateField('guardianPhone', e.target.value)}
                  placeholder="+91 ..."
                />
              </label>
            </>
          )}
        </div>
      </div>

      {/* Contact, Signature & Back Side */}
      <div className="panel-section">
        <h3>Contact, Dates, Signature & Back Side</h3>
        <div className="form-grid-2">
          <label className="field">
            <span>Email</span>
            <input type="email" value={card.email || ''} onChange={(e) => updateField('email', e.target.value)} />
          </label>
          <label className="field">
            <span>{isStudent ? 'Student Phone' : 'Phone'}</span>
            <input type="text" value={card.phone || ''} onChange={(e) => updateField('phone', e.target.value)} />
          </label>
          <label className="field">
            <span>Blood Group</span>
            <input type="text" value={card.bloodGroup || ''} onChange={(e) => updateField('bloodGroup', e.target.value)} />
          </label>
          <label className="field">
            <span>Address / City</span>
            <input type="text" value={card.address || ''} onChange={(e) => updateField('address', e.target.value)} />
          </label>
          <label className="field">
            <span>Issue Date</span>
            <input type="date" value={card.issueDate || ''} onChange={(e) => updateField('issueDate', e.target.value)} />
          </label>
          <label className="field">
            <span>Valid Thru / Expiry</span>
            <input type="date" value={card.expiryDate || ''} onChange={(e) => updateField('expiryDate', e.target.value)} />
          </label>
        </div>

        <div className="media-upload-row">
          <div className="media-card">
            <span className="media-label">Authorized Signature</span>
            <div className="media-actions">
              <label className="btn btn-outline btn-xs upload-label">
                <Upload size={13} />
                <span>{card.signature ? 'Update Signature' : 'Upload Signature'}</span>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleImagePick('signature', e.target.files?.[0])}
                />
              </label>
              {card.signature && (
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => updateField('signature', '')}
                  title="Remove Signature"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="form-grid-1">
          <label className="field">
            <span>Back Side Emergency Contact</span>
            <input
              type="text"
              value={card.backEmergencyContact || ''}
              onChange={(e) => updateField('backEmergencyContact', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Back Side Notes / Return Instructions</span>
            <textarea
              rows={2}
              value={card.backNotes || ''}
              onChange={(e) => updateField('backNotes', e.target.value)}
            />
          </label>
        </div>
      </div>

      {/* QR Code Generator */}
      <div className="panel-section">
        <div className="section-head">
          <h3><QrCode size={15} /> QR Code Generator</h3>
        </div>
        <div className="form-grid-2">
          <label className="field">
            <span>QR Payload Format</span>
            <select value={card.qrMode || 'template'} onChange={(e) => updateField('qrMode', e.target.value)}>
              <option value="template">Custom Token Template</option>
              <option value="vcard">vCard (Contact Card)</option>
              <option value="json">Structured JSON</option>
              <option value="verify_url">Backend Verification URL</option>
              <option value="custom">Literal Custom Text / URL</option>
            </select>
          </label>
          {card.qrMode === 'custom' ? (
            <label className="field">
              <span>Custom QR Content</span>
              <input
                type="text"
                value={card.qrCustomText || ''}
                onChange={(e) => updateField('qrCustomText', e.target.value)}
                placeholder="https://example.com/verify/123"
              />
            </label>
          ) : card.qrMode === 'template' ? (
            <label className="field">
              <span>Token Template</span>
              <input
                type="text"
                value={card.qrTemplate || ''}
                onChange={(e) => updateField('qrTemplate', e.target.value)}
              />
            </label>
          ) : (
            <div className="field">
              <span>Encoded Output Preview</span>
              <div className="qr-payload-preview">{buildQrPayload(card)}</div>
            </div>
          )}
        </div>
      </div>

      {/* Extensible Custom Fields */}
      <div className="panel-section">
        <div className="section-head">
          <h3>Extensible Custom Fields</h3>
          <button type="button" className="btn btn-outline btn-sm" onClick={addCustomField}>
            <Plus size={14} /> Add Field
          </button>
        </div>
        {(card.customFields || []).length === 0 ? (
          <p className="muted-hint">Add any extra fields (Hostel Room, Bus Route, Library ID, Zone) to render on the ID card.</p>
        ) : (
          <div className="custom-fields-list">
            {(card.customFields || []).map((cf, idx) => (
              <div key={cf.key || idx} className="custom-field-row">
                <input
                  type="text"
                  value={cf.label}
                  onChange={(e) => updateCustomField(idx, 'label', e.target.value)}
                  placeholder="Label"
                />
                <input
                  type="text"
                  value={cf.value}
                  onChange={(e) => updateCustomField(idx, 'value', e.target.value)}
                  placeholder="Value"
                />
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => removeCustomField(idx)}
                  title="Remove field"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
