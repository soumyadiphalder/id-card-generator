const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/health'),

  listCards: () => request('/cards'),
  saveCard: (card) => request('/cards', { method: 'POST', body: JSON.stringify({ card }) }),
  updateCard: (id, card) => request(`/cards/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ card }) }),
  saveBatchCards: (cards) => request('/cards/batch', { method: 'POST', body: JSON.stringify({ cards }) }),
  deleteCard: (id) => request(`/cards/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearCards: () => request('/cards', { method: 'DELETE' }),

  getOrganization: () => request('/organization'),
  saveOrganization: (organization) => request('/organization', { method: 'PUT', body: JSON.stringify({ organization }) }),

  listTemplates: () => request('/templates'),
  saveTemplate: (template) => request('/templates', { method: 'POST', body: JSON.stringify({ template }) }),
  deleteTemplate: (id) => request(`/templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getSettings: () => request('/settings'),
  saveSettings: (settings) => request('/settings', { method: 'PUT', body: JSON.stringify({ settings }) }),

  listUploads: () => request('/uploads'),

  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/upload', { method: 'POST', body: formData });
  },
};
