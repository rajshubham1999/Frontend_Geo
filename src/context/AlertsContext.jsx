import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAlertSocket } from '../hooks/useAlertSocket';
import { useToast } from './ToastContext';
import { alertApi } from '../api';
import { categoryMeta } from '../utils/format';

const AlertsContext = createContext(null);

/** Holds the live alert feed (seeded from the server) and the WebSocket connection status. */
export function AlertsProvider({ children }) {
  const toast = useToast();
  const [feed, setFeed] = useState([]);
  const [unread, setUnread] = useState(0);
  const [lastAlertAt, setLastAlertAt] = useState(0);
  // Bumped whenever any window creates/updates/deletes data -> pages reload
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    alertApi.recentEvents().then((d) => setFeed(d.events || [])).catch(() => {});
  }, []);

  const handleAlert = useCallback((alert) => {
    setFeed((f) => [alert, ...f.filter((a) => a.event_id !== alert.event_id)].slice(0, 100));
    setUnread((n) => n + 1);
    setLastAlertAt(Date.now());
    const restricted = alert.geofence.category === 'restricted_zone';
    toast.push({
      variant: restricted ? 'danger' : alert.event_type === 'entry' ? 'success' : 'warning',
      icon: restricted ? '🚨' : alert.event_type === 'entry' ? '➡️' : '⬅️',
      title: `${alert.vehicle.vehicle_number} ${alert.event_type === 'entry' ? 'entered' : 'exited'} ${alert.geofence.geofence_name}`,
      message: `${categoryMeta(alert.geofence.category).label} · driver ${alert.vehicle.driver_name}`,
      duration: restricted ? 10000 : 6000,
    });
  }, [toast]);

  const handleDataChange = useCallback(() => setDataVersion((v) => v + 1), []);
  const status = useAlertSocket(handleAlert, handleDataChange);
  const value = useMemo(
    () => ({ feed, status, unread, lastAlertAt, dataVersion, markRead: () => setUnread(0) }),
    [feed, status, unread, lastAlertAt, dataVersion],
  );
  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
}

export const useAlerts = () => useContext(AlertsContext);
