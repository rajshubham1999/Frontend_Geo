import { useState } from 'react';
import { violationApi, geofenceApi, vehicleApi } from '../api';
import { useAsync } from '../hooks/useAsync';
import { useAlerts } from '../context/AlertsContext';
import { Card, CategoryBadge, EventBadge, EmptyState, ErrorBanner, Field, Spinner } from '../components/ui';
import { formatDateTime, fmtCoord, localInputToIso } from '../utils/format';

const PAGE_SIZES = [25, 50, 100, 250, 500];
const EMPTY = { vehicle_id: '', geofence_id: '', start_date: '', end_date: '' };

export default function History() {
  const [filters, setFilters] = useState(EMPTY);
  const [limit, setLimit] = useState(50);
  const [page, setPage] = useState(0);
  const { dataVersion, lastAlertAt } = useAlerts();

  const options = useAsync(async () => {
    const [g, v] = await Promise.all([geofenceApi.list(), vehicleApi.list()]);
    return { geofences: g.geofences, vehicles: v.vehicles };
  }, [dataVersion]);

  const { data, loading, error, reload } = useAsync(() => violationApi.history({
    vehicle_id: filters.vehicle_id, geofence_id: filters.geofence_id,
    start_date: localInputToIso(filters.start_date), end_date: localInputToIso(filters.end_date),
    limit, offset: page * limit,
  }), [filters, limit, page, dataVersion, lastAlertAt]);

  const update = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(0); };
  const rows = data?.violations || [];
  const total = data?.total_count || 0;
  const pages = Math.max(1, Math.ceil(total / limit));
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="stack">
      <Card title="Filters">
        <div className="filters">
          <Field label="Vehicle">
            <select value={filters.vehicle_id} onChange={update('vehicle_id')}>
              <option value="">All vehicles</option>
              {(options.data?.vehicles || []).map((v) => <option key={v.id} value={v.id}>{v.vehicle_number}</option>)}
            </select>
          </Field>
          <Field label="Geofence">
            <select value={filters.geofence_id} onChange={update('geofence_id')}>
              <option value="">All geofences</option>
              {(options.data?.geofences || []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </Field>
          <Field label="From"><input type="datetime-local" value={filters.start_date} onChange={update('start_date')} /></Field>
          <Field label="To"><input type="datetime-local" value={filters.end_date} onChange={update('end_date')} /></Field>
          <div className="filters-actions">
            <button className="btn btn-ghost" disabled={!hasFilters} onClick={() => { setFilters(EMPTY); setPage(0); }}>Reset</button>
          </div>
        </div>
      </Card>

      <Card title="Geofence events" subtitle={`${total.toLocaleString()} event${total === 1 ? '' : 's'} found`}
        actions={loading ? <Spinner small /> : <button className="btn btn-ghost btn-sm" onClick={reload}>↻ Refresh</button>}>
        <ErrorBanner error={error} onRetry={reload} />
        {loading && !data ? <div className="center"><Spinner /></div> : rows.length === 0 ? (
          <EmptyState icon="🕘" title="No events found">{hasFilters ? 'Try widening your filters.' : 'Entry and exit events appear here as vehicles move.'}</EmptyState>
        ) : (
          <>
            <div className={`table-wrap ${loading ? 'loading' : ''}`}>
              <table>
                <thead><tr><th>Time</th><th>Vehicle</th><th>Event</th><th>Geofence</th><th>Location</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>{formatDateTime(r.timestamp)}</td>
                      <td><strong>{r.vehicle_number}</strong></td>
                      <td><EventBadge type={r.event_type} /></td>
                      <td>{r.geofence_name} <CategoryBadge category={r.geofence_category} /></td>
                      <td className="mono small">{fmtCoord(r.latitude)}, {fmtCoord(r.longitude)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <span className="muted">Rows per page
                <select className="select-sm" value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(0); }}>
                  {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </span>
              <span className="muted">Page {page + 1} of {pages}</span>
              <div className="row">
                <button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Prev</button>
                <button className="btn btn-ghost btn-sm" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>Next →</button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
