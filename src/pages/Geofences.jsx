import { useState } from 'react';
import { geofenceApi, vehicleApi } from '../api';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { useAlerts } from '../context/AlertsContext';
import FleetMap from '../components/FleetMap';
import { Card, CategoryBadge, EmptyState, ErrorBanner, Field, Button, Spinner } from '../components/ui';
import { CATEGORIES, formatDateTime } from '../utils/format';

const EMPTY = { name: '', description: '', category: 'delivery_zone' };

export default function Geofences() {
  const toast = useToast();
  const { dataVersion } = useAlerts();
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [points, setPoints] = useState([]);
  const [mode, setMode] = useState('draw'); // draw | json
  const [json, setJson] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsync(() => geofenceApi.list(filter), [filter, dataVersion]);
  const vehicles = useAsync(() => vehicleApi.list(), [dataVersion]);
  const geofences = data?.geofences || [];

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const buildCoordinates = () => {
    if (mode === 'json') {
      const parsed = JSON.parse(json);
      if (!Array.isArray(parsed)) throw new Error('Coordinates must be a JSON array of [lat, lng] pairs');
      return parsed;
    }
    if (points.length < 3) throw new Error('Click at least 3 points on the map to draw the polygon');
    return [...points, points[0]]; // close the polygon
  };

  const submit = async (e) => {
    e.preventDefault();
    let coordinates;
    try { coordinates = buildCoordinates(); } catch (err) { return toast.error('Invalid polygon', err.message); }
    setSaving(true);
    try {
      const res = await geofenceApi.create({ ...form, coordinates });
      toast.success('Geofence created', `${res.name} (${res.id}) is now active`);
      setForm(EMPTY); setPoints([]); setJson('');
      reload();
    } catch (err) {
      toast.error('Could not create geofence', err.message);
    } finally { setSaving(false); }
  };

  const remove = async (g) => {
    if (!window.confirm(`Delete geofence "${g.name}"? Its alert rules and history will be removed too.`)) return;
    try { await geofenceApi.remove(g.id); toast.success('Geofence deleted', g.name); reload(); }
    catch (err) { toast.error('Delete failed', err.message); }
  };

  return (
    <div className="stack">
      <div className="grid-1-2">
        <Card title="Create geofence" subtitle="Draw on the map or paste coordinates">
          <form onSubmit={submit} className="form">
            <Field label="Name *"><input value={form.name} onChange={set('name')} placeholder="Downtown Delivery Zone" required /></Field>
            <Field label="Description"><textarea rows={2} value={form.description} onChange={set('description')} placeholder="Main delivery area for downtown customers" /></Field>
            <Field label="Category *">
              <select value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>

            <div className="segmented">
              <button type="button" className={mode === 'draw' ? 'on' : ''} onClick={() => setMode('draw')}>✏️ Draw on map</button>
              <button type="button" className={mode === 'json' ? 'on' : ''} onClick={() => setMode('json')}>{'{ }'} Coordinates</button>
            </div>

            {mode === 'draw' ? (
              <div className="draw-box">
                <div><strong>{points.length}</strong> point{points.length === 1 ? '' : 's'} placed {points.length < 3 && <span className="muted">· need {3 - points.length} more</span>}</div>
                <p className="muted">Click the map to add vertices. The polygon closes automatically.</p>
                <div className="row">
                  <button type="button" className="btn btn-ghost btn-sm" disabled={!points.length} onClick={() => setPoints((p) => p.slice(0, -1))}>↶ Undo</button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={!points.length} onClick={() => setPoints([])}>Clear</button>
                </div>
              </div>
            ) : (
              <Field label="Coordinates (JSON)" hint="[[lat, lng], …] — first and last point must match, min 4 points">
                <textarea rows={6} className="mono" value={json} onChange={(e) => setJson(e.target.value)}
                  placeholder={'[[37.7749,-122.4194],[37.7849,-122.4194],[37.7849,-122.4094],[37.7749,-122.4094],[37.7749,-122.4194]]'} />
              </Field>
            )}
            <Button type="submit" loading={saving}>Create geofence</Button>
          </form>
        </Card>

        <Card title="Map" subtitle={mode === 'draw' ? 'Click to place polygon vertices' : 'Existing geofences'}>
          <FleetMap geofences={geofences} vehicles={vehicles.data?.vehicles || []} draft={mode === 'draw' ? points : []}
            onMapClick={mode === 'draw' ? (p) => setPoints((prev) => [...prev, p]) : undefined} height={520} autoFit={!points.length} />
        </Card>
      </div>

      <Card title="All geofences" subtitle={`${geofences.length} shown`}
        actions={
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="select-sm">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        }>
        <ErrorBanner error={error} onRetry={reload} />
        {loading && !data ? <div className="center"><Spinner /></div> : geofences.length === 0 ? (
          <EmptyState title="No geofences yet">Draw your first zone on the map above.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Category</th><th>Points</th><th>Created</th><th>ID</th><th /></tr></thead>
              <tbody>
                {geofences.map((g) => (
                  <tr key={g.id}>
                    <td><strong>{g.name}</strong>{g.description && <div className="muted small">{g.description}</div>}</td>
                    <td><CategoryBadge category={g.category} /></td>
                    <td>{g.coordinates.length - 1}</td>
                    <td>{formatDateTime(g.created_at)}</td>
                    <td><code>{g.id}</code></td>
                    <td><button className="btn btn-ghost btn-sm danger" onClick={() => remove(g)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
