import { useEffect, useState } from 'react';
import { vehicleApi, geofenceApi } from '../api';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { useAlerts } from '../context/AlertsContext';
import FleetMap from '../components/FleetMap';
import { Card, CategoryBadge, EmptyState, ErrorBanner, Field, Button, Spinner, EventBadge } from '../components/ui';
import { VEHICLE_TYPES, VEHICLE_ICONS, fmtCoord, timeAgo, toLocalInput, localInputToIso } from '../utils/format';

const EMPTY = { vehicle_number: '', driver_name: '', vehicle_type: 'truck', phone: '' };

function RegisterVehicle({ onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await vehicleApi.create(form);
      toast.success('Vehicle registered', `${res.vehicle_number} (${res.id})`);
      setForm(EMPTY);
      onCreated(res.id);
    } catch (err) { toast.error('Could not register vehicle', err.message); }
    finally { setSaving(false); }
  };

  return (
    <Card title="Register vehicle">
      <form className="form" onSubmit={submit}>
        <Field label="Vehicle number *"><input value={form.vehicle_number} onChange={set('vehicle_number')} placeholder="KA-01-AB-1234" required /></Field>
        <Field label="Driver name *"><input value={form.driver_name} onChange={set('driver_name')} placeholder="John Doe" required /></Field>
        <div className="row-2">
          <Field label="Type *">
            <select value={form.vehicle_type} onChange={set('vehicle_type')}>
              {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{VEHICLE_ICONS[t]} {t}</option>)}
            </select>
          </Field>
          <Field label="Phone *"><input value={form.phone} onChange={set('phone')} placeholder="+1234567890" required /></Field>
        </div>
        <Button type="submit" loading={saving}>Register vehicle</Button>
      </form>
    </Card>
  );
}

function UpdateLocation({ vehicles, selectedId, onSelect, point, setPoint, onUpdated }) {
  const toast = useToast();
  const [ts, setTs] = useState(toLocalInput());
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  const setCoord = (i) => (e) => {
    const v = e.target.value === '' ? '' : Number(e.target.value);
    setPoint((p) => { const next = [...(p || ['', ''])]; next[i] = v; return next; });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!selectedId) return toast.error('Select a vehicle first');
    if (!point || point[0] === '' || point[1] === '') return toast.error('Pick a location', 'Click on the map or enter coordinates');
    setSaving(true);
    try {
      const res = await vehicleApi.updateLocation({
        vehicle_id: selectedId, latitude: Number(point[0]), longitude: Number(point[1]), timestamp: localInputToIso(ts),
      });
      setResult(res);
      toast.success('Location updated', res.current_geofences.length ? `Inside ${res.current_geofences.length} geofence(s)` : 'Not inside any geofence');
      setTs(toLocalInput());
      onUpdated();
    } catch (err) { toast.error('Location update failed', err.message); }
    finally { setSaving(false); }
  };

  return (
    <Card title="Update location" subtitle="Click the map to set a position">
      <form className="form" onSubmit={submit}>
        <Field label="Vehicle *">
          <select value={selectedId || ''} onChange={(e) => { onSelect(e.target.value); setResult(null); }}>
            <option value="">{vehicles.length ? 'Select a vehicle…' : 'No vehicles yet — register one below ↓'}</option>
            {vehicles.map((v) => <option key={v.id} value={v.id}>{VEHICLE_ICONS[v.vehicle_type] || '🚘'} {v.vehicle_number} — {v.driver_name}</option>)}
          </select>
        </Field>
        {vehicles.length === 0 && (
          <div className="draw-box small">🚚 Register a vehicle in the <strong>Register vehicle</strong> form below first, then select it here.</div>
        )}
        <div className="row-2">
          <Field label="Latitude"><input type="number" step="any" min={-90} max={90} value={point?.[0] ?? ''} onChange={setCoord(0)} /></Field>
          <Field label="Longitude"><input type="number" step="any" min={-180} max={180} value={point?.[1] ?? ''} onChange={setCoord(1)} /></Field>
        </div>
        <Field label="Timestamp"><input type="datetime-local" value={ts} onChange={(e) => setTs(e.target.value)} /></Field>
        <Button type="submit" loading={saving}>📍 Send location</Button>
      </form>
      {result && (
        <div className="result-box">
          <div className="small muted">Result</div>
          {result.events?.length > 0 && (
            <div className="row wrap">{result.events.map((ev) => <span key={ev.geofence_id + ev.event_type}><EventBadge type={ev.event_type} /> <code>{ev.geofence_id}</code></span>)}</div>
          )}
          {result.current_geofences.length === 0 ? <div>Outside all geofences</div> : (
            <ul className="plain">{result.current_geofences.map((g) => <li key={g.geofence_id}>✅ Inside <strong>{g.geofence_name}</strong> {g.category && <CategoryBadge category={g.category} />}</li>)}</ul>
          )}
          {result.note && <div className="muted small">{result.note}</div>}
        </div>
      )}
    </Card>
  );
}

function VehicleDetail({ vehicleId, refreshKey }) {
  const { data, loading, error } = useAsync(() => (vehicleId ? vehicleApi.getLocation(vehicleId) : Promise.resolve(null)), [vehicleId, refreshKey]);
  if (!vehicleId) return <EmptyState icon="👆" title="Select a vehicle">See its current location and geofence status.</EmptyState>;
  if (loading && !data) return <div className="center"><Spinner /></div>;
  if (error) return <ErrorBanner error={error} />;
  if (!data) return null;
  return (
    <div className="detail">
      <div className="detail-title">{data.vehicle_number} <code>{data.vehicle_id}</code></div>
      {data.current_location ? (
        <div className="muted">📍 {fmtCoord(data.current_location.latitude)}, {fmtCoord(data.current_location.longitude)} · {timeAgo(data.current_location.timestamp)}</div>
      ) : <div className="muted">No location reported yet</div>}
      <div className="row wrap" style={{ marginTop: 8 }}>
        {data.current_geofences.length === 0 ? <span className="muted">Not inside any geofence</span>
          : data.current_geofences.map((g) => <span key={g.geofence_id} className="chip">{g.geofence_name} <CategoryBadge category={g.category} /></span>)}
      </div>
    </div>
  );
}

export default function Vehicles() {
  const { lastAlertAt, dataVersion } = useAlerts();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState('');
  const [point, setPoint] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const vehiclesQ = useAsync(() => vehicleApi.list(), [dataVersion]);
  const geofencesQ = useAsync(() => geofenceApi.list(), [dataVersion]);
  const vehicles = vehiclesQ.data?.vehicles || [];

  useEffect(() => { if (lastAlertAt || dataVersion) setRefreshKey((k) => k + 1); }, [lastAlertAt, dataVersion]);
  const refresh = () => { vehiclesQ.reload(); setRefreshKey((k) => k + 1); };

  const remove = async (v) => {
    if (!window.confirm(`Delete vehicle ${v.vehicle_number}? Its history will be removed too.`)) return;
    try { await vehicleApi.remove(v.id); toast.success('Vehicle deleted', v.vehicle_number); if (selectedId === v.id) setSelectedId(''); refresh(); }
    catch (err) { toast.error('Delete failed', err.message); }
  };

  return (
    <div className="stack">
      <div className="grid-1-2">
        <div className="stack">
          <UpdateLocation vehicles={vehicles} selectedId={selectedId} onSelect={setSelectedId} point={point} setPoint={setPoint} onUpdated={refresh} />
          <RegisterVehicle onCreated={(id) => { refresh(); setSelectedId(id); }} />
        </div>
        <div className="stack">
          <Card title="Map" subtitle="Click anywhere to set the selected vehicle's new position">
            <FleetMap geofences={geofencesQ.data?.geofences || []} vehicles={vehicles} pickedPoint={point && point[0] !== '' && point[1] !== '' ? point : null}
              onMapClick={setPoint} highlightVehicleId={selectedId} height={440} autoFit={!point} />
          </Card>
          <Card title="Vehicle status"><VehicleDetail vehicleId={selectedId} refreshKey={refreshKey} /></Card>
        </div>
      </div>

      <Card title="Registered vehicles" subtitle={`${vehicles.length} total`}>
        <ErrorBanner error={vehiclesQ.error} onRetry={vehiclesQ.reload} />
        {vehiclesQ.loading && !vehiclesQ.data ? <div className="center"><Spinner /></div> : vehicles.length === 0 ? (
          <EmptyState icon="🚚" title="No vehicles yet">Register your first vehicle above.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Vehicle</th><th>Driver</th><th>Type</th><th>Last location</th><th>Status</th><th /></tr></thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id} className={`clickable ${selectedId === v.id ? 'selected' : ''}`} onClick={() => setSelectedId(v.id)}>
                    <td><strong>{v.vehicle_number}</strong><div className="muted small"><code>{v.id}</code></div></td>
                    <td>{v.driver_name}<div className="muted small">{v.phone}</div></td>
                    <td>{VEHICLE_ICONS[v.vehicle_type] || '🚘'} {v.vehicle_type}</td>
                    <td>{v.current_location ? <>{fmtCoord(v.current_location.latitude)}, {fmtCoord(v.current_location.longitude)}<div className="muted small">{timeAgo(v.current_location.timestamp)}</div></> : <span className="muted">—</span>}</td>
                    <td><span className="badge badge-active">● {v.status}</span></td>
                    <td><button className="btn btn-ghost btn-sm danger" onClick={(e) => { e.stopPropagation(); remove(v); }}>Delete</button></td>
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
