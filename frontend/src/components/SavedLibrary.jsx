import React, { useState } from 'react';
import { Trash2, Edit3, RefreshCw, Search, User } from 'lucide-react';

export default function SavedLibrary({
  savedCards,
  savedTemplates,
  onLoadCard,
  onDeleteCard,
  onLoadTemplate,
  onDeleteTemplate,
  onRefresh,
  backendOnline,
}) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const filteredCards = savedCards.filter((c) => {
    if (typeFilter !== 'all' && (c.profileType || 'employee') !== typeFilter) {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.fullName || '').toLowerCase().includes(q) ||
      (c.idNumber || '').toLowerCase().includes(q) ||
      (c.rollNumber || '').toLowerCase().includes(q) ||
      (c.department || '').toLowerCase().includes(q) ||
      (c.orgName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="library-workspace">
      <div className="batch-toolbar">
        <div className="batch-toolbar-left">
          <h2>Saved Student / Staff Profiles & Templates</h2>
          <span className={`status-dot ${backendOnline ? 'online' : 'offline'}`}>
            {backendOnline ? 'PHP API Connected' : 'Local Fallback Mode'}
          </span>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onRefresh}>
          <RefreshCw size={14} /> Refresh from Server
        </button>
      </div>

      <div className="library-grid">
        <section className="panel-section">
          <div className="section-head">
            <h3>Saved Profiles ({filteredCards.length})</h3>
            <div className="inline-actions">
              <select
                className="compact-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="student">Students</option>
                <option value="employee">Staff / Employee</option>
                <option value="visitor">Visitors</option>
              </select>
              <div className="search-input-box">
                <Search size={14} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, roll no, ID..."
                />
              </div>
            </div>
          </div>

          {filteredCards.length === 0 ? (
            <p className="muted-hint">No saved profiles yet. Add or update a student profile in Individual mode.</p>
          ) : (
            <div className="saved-list">
              {filteredCards.map((card) => (
                <div key={card.id} className="saved-item">
                  <div className="saved-item-left">
                    <div className="saved-avatar">
                      {card.photo ? <img src={card.photo} alt={card.fullName} /> : <User size={16} />}
                    </div>
                    <div className="saved-item-info">
                      <strong>
                        {card.fullName || 'Unnamed'}{' '}
                        <span className="mini-role-tag">{card.profileType || 'employee'}</span>
                      </strong>
                      <span>
                        {card.idNumber}
                        {card.rollNumber ? ` • Roll: ${card.rollNumber}` : ''}
                        {card.role ? ` • ${card.role}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="inline-actions">
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => onLoadCard(card)}>
                      <Edit3 size={13} /> Edit / Update
                    </button>
                    <button type="button" className="icon-btn danger" onClick={() => onDeleteCard(card.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel-section">
          <h3>Saved Custom Templates ({savedTemplates.length})</h3>
          {savedTemplates.length === 0 ? (
            <p className="muted-hint">No custom templates saved yet. Save one from the Design Studio tab.</p>
          ) : (
            <div className="saved-list">
              {savedTemplates.map((tpl) => (
                <div key={tpl.id} className="saved-item">
                  <div className="saved-item-info">
                    <strong>{tpl.name}</strong>
                    <span>{tpl.widthMm}×{tpl.heightMm}mm • {tpl.layoutMode}</span>
                  </div>
                  <div className="inline-actions">
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => onLoadTemplate(tpl)}>
                      Apply
                    </button>
                    <button type="button" className="icon-btn danger" onClick={() => onDeleteTemplate(tpl.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
