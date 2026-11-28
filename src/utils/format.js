export const CATEGORIES = [
  { value: 'delivery_zone', label: 'Delivery zone', color: '#3b82f6' },
  { value: 'restricted_zone', label: 'Restricted zone', color: '#ef4444' },
  { value: 'toll_zone', label: 'Toll zone', color: '#f59e0b' },
  { value: 'customer_area', label: 'Customer area', color: '#10b981' },
];
export const categoryMeta = (value) => CATEGORIES.find((c) => c.value === value) || { label: value, color: '#64748b' };

export const VEHICLE_TYPES = ['truck', 'car', 'van', 'motorcycle', 'bus'];
export const VEHICLE_ICONS = { truck: '🚚', car: '🚗', van: '🚐', motorcycle: '🏍️', bus: '🚌' };

export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const timeAgo = (iso) => {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return formatDateTime(iso);
};

export const fmtCoord = (n) => (typeof n === 'number' ? n.toFixed(5) : '—');

/** datetime-local value <-> ISO helpers */
export const toLocalInput = (date = new Date()) => {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
export const localInputToIso = (v) => (v ? new Date(v).toISOString() : undefined);
