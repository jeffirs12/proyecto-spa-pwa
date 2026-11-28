const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
let currentController = null;

export const apiService = {
  async getItems(endpoint = '/api/items') {
    if (currentController) {
      currentController.abort();
    }
    currentController = new AbortController();

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        method: 'GET',
        headers: {
          Accept: 'application/json'
        },
        signal: currentController.signal
      });

      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        return null;
      }
      throw error;
    } finally {
      currentController = null;
    }
  },

  async createItem(endpoint = '/api/items', payload) {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Error HTTP ${response.status} al crear el registro`);
    }

    return await response.json();
  },

  async deleteItem(id, endpoint = '/api/items') {
    const response = await fetch(`${BASE_URL}${endpoint}/${id}`, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Error HTTP ${response.status} al eliminar el registro`);
    }
  }
};