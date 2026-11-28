import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { geofenceApi, vehicleApi, alertApi } from '../api';
import { useAsync } from '../hooks/useAsync';
import { useAlerts } from '../context/AlertsContext';
import FleetMap from '../components/FleetMap';
import AlertFeed from '../components/AlertFeed';
import { Card, StatCard, ErrorBanner, Spinner } from '../components/ui';

export default function Dashboard() {
  const { lastAlertAt, dataVersion, feed } = useAlerts();
  const { data, loading, error, reload } = useAsync(async () => {
    const [g, v, a] = await Promise.all([geofenceApi.list(), vehicleApi.list(), alertApi.list()]);
    return { geofences: g.geofences, vehicles: v.vehicles, rules: a.alerts };
  });

  // Refresh vehicle positions when a live alert arrives
  useEffect(() => { if (lastAlertAt || dataVersion) reload(); }, [lastAlertAt, dataVersion, reload]);

  const geofences = data?.geofences || [];
  const vehicles = data?.vehicles || [];
  const restricted = geofences.filter((g) => g.category === 'restricted_zone').length;

  return (
    <div className="stack">
      <ErrorBanner error={error} onRetry={reload} />
      <div className="stats">
        <StatCard icon="🗺️" label="Geofences" value={data && geofences.length} accent="#3b82f6" />
        <StatCard icon="⛔" label="Restricted zones" value={data && restricted} accent="#ef4444" />
        <StatCard icon="🚚" label="Vehicles tracked" value={data && vehicles.length} accent="#10b981" />
        <StatCard icon="🔔" label="Active alert rules" value={data && data.rules.filter((r) => r.status === 'active').length} accent="#f59e0b" />
      </div>
      <div className="grid-2-1">
        <Card title="Live fleet map" subtitle="Geofences and the latest position of every vehicle"
          actions={loading ? <Spinner small /> : <button className="btn btn-ghost btn-sm" onClick={reload}>↻ Refresh</button>}>
          <FleetMap geofences={geofences} vehicles={vehicles} height={520} />
        </Card>
        <Card title="Recent alerts" subtitle={`${feed.length} received`} actions={<Link className="btn btn-ghost btn-sm" to="/history">View history →</Link>}>
          <div className="scroll-520"><AlertFeed /></div>
        </Card>
      </div>
    </div>
  );
}
