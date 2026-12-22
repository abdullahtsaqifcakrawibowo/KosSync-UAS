// Lokal: arahkan ke Bun di localhost. Produksi: gunakan origin/domain yang sama.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3001' : '');

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke API. Pastikan server Bun aktif di port 3001.');
  }

  const text = await response.text();
  let result = {};
  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Respons server bukan JSON yang valid. Periksa server backend.');
  }

  if (!response.ok) throw new Error(result.message || `Permintaan gagal (${response.status}).`);
  return result;
}

function createResource(resource) {
  return {
    list: () => request(`/api/${resource}`),
    create: (data) => request(`/api/${resource}`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    update: (id, data) => request(`/api/${resource}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
    remove: (id) => request(`/api/${resource}/${id}`, { method: 'DELETE' })
  };
}

export const api = {
  health: () => request('/api/health'),
  rooms: createResource('rooms'),
  tenants: createResource('tenants'),
  bills: createResource('bills'),
  complaints: createResource('complaints')
};
