import { request } from './client';

export const geofenceApi = {
  list: (category) => request('/geofences', { query: { category } }),
  create: (payload) => request('/geofences', { method: 'POST', body: payload }),
  remove: (id) => request(`/geofences/${id}`, { method: 'DELETE' }),
};

export const vehicleApi = {
  list: () => request('/vehicles'),
  create: (payload) => request('/vehicles', { method: 'POST', body: payload }),
  remove: (id) => request(`/vehicles/${id}`, { method: 'DELETE' }),
  updateLocation: (payload) => request('/vehicles/location', { method: 'POST', body: payload }),
  getLocation: (id) => request(`/vehicles/location/${id}`),
};

export const alertApi = {
  list: (filters) => request('/alerts', { query: filters }),
  configure: (payload) => request('/alerts/configure', { method: 'POST', body: payload }),
  setStatus: (id, status) => request(`/alerts/${id}`, { method: 'PATCH', body: { status } }),
  remove: (id) => request(`/alerts/${id}`, { method: 'DELETE' }),
  recentEvents: () => request('/alerts/events', { query: { limit: 30 } }),
};

export const violationApi = {
  history: (filters) => request('/violations/history', { query: filters }),
};
