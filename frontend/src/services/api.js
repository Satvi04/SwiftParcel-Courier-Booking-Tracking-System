const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const request = async (endpoint, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return data;
};

export const loginUser = (credentials) =>
  request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });

export const registerUser = (payload) =>
  request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

export const fetchHubs = () => request('/hubs');

export const toggleHubStatus = (hubId, token) =>
  request(`/hubs/${hubId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

export const bookParcel = (payload, token) =>
  request('/parcels', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });

export const fetchMyParcels = (token) =>
  request('/parcels/my', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

export const fetchAllParcels = (token) =>
  request('/parcels', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

export const cancelParcel = (parcelId, token) =>
  request(`/parcels/${parcelId}/cancel`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

export const updateParcelStatus = (parcelId, status, token) =>
  request(`/parcels/${parcelId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
