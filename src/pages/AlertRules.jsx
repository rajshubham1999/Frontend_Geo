import { useState } from 'react';
import { alertApi, geofenceApi, vehicleApi } from '../api';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { useAlerts } from '../context/AlertsContext';
import { Card, CategoryBadge, EventBadge, EmptyState, ErrorBanner, Field, Button, Spinner } from '../components/ui';
import { formatDateTime } from '../utils/format';

const EMPTY = { geofence_id: '', vehicle_id: '', event_type: 'entry' };

export default function AlertRules() {
  const toast = useToast();
  const { dataVersion } = useAlerts();
  const [form, setForm] = useState(EMPTY);
  const [filters, setFilters] = useState({ geofence_id: '', vehicle_id: '' });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const options = useAsync(async () => {
    const [g, v] = await Promise.all([geofenceApi.list(), vehicleApi.list()]);
    return { geofences: g.geofences, vehicles: v.vehicles };
  }, [dataVersion]);
  const rulesQ = useAsync(() => alertApi.list(filters), [filters.geofence_id, filters.vehicle_id, dataVersion]);
  const rules = rulesQ.data?.alerts || [];
  const geofences = options.data?.geofences || [];
  const vehicles = options.data?.vehicles || [];

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { geofence_id: form.geofence_id, event_type: form.event_type, ...(form.vehicle_id && { vehicle_id: form.vehicle_id }) };
      const res = await alertApi.configure(payload);
      toast.success('Alert rule created', `${res.alert_id} · ${res.event_type}`);
      setForm(EMPTY);
      rulesQ.reload();
    } catch (err) { toast.error('Could not create rule', err.message); }
    finally { setSaving(false); }
  };

  const toggle = async (r) => {
    setBusyId(r.alert_id);
    try { await alertApi.setStatus(r.alert_id, r.status === 'active' ? 'inactive' : 'active'); rulesQ.reload(); }
    catch (err) { toast.error('Update failed', err.message); }
    finally { setBusyId(null); }
  };

  const remove = async (r) => {
    if (!window.confirm('Delete this alert rule?')) return;
    setBusyId(r.alert_id);
    try { await alertApi.remove(r.alert_id); toast.success('Rule deleted'); rulesQ.reload(); }
    catch (err) { toast.error('Delete failed', err.message); }
    finally { setBusyId(null); }
  };

  return (
    <div className="grid-1-2">
      <Card title="Configure alert" subtitle="Get notified in real time when vehicles cross a geofence">
        <form className="form" onSubmit={submit}>
          <Field label="Geofence *">
            <select value={form.geofence_id} onChange={set('geofence_id')} required>
              <option value="">{options.loading ? 'Loading…' : 'Select a geofence…'}</option>
              {geofences.map((g) => <option key={g.id} value={g.id}>{g.category === 'restricted_zone' ? '⛔ ' : ''}{g.name}</option>)}
            </select>
          </Field>
          <Field label="Vehicle" hint="Leave empty to alert for all vehicles">
            <select value={form.vehicle_id} onChange={set('vehicle_id')}>
              <option value="">All vehicles</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicle_number} — {v.driver_name}</option>)}
            </select>
          </Field>
          <Field label="Trigger on *">
            <div className="segmented">
              {['entry', 'exit', 'both'].map((t) => (
                <button key={t} type="button" className={form.event_type === t ? 'on' : ''} onClick={() => setForm((f) => ({ ...f, event_type: t }))}>
                  {t === 'entry' ? '↘ Entry' : t === 'exit' ? '↗ Exit' : '⇄ Both'}
                </button>
              ))}
            </div>
          </Field>
          <Button type="submit" loading={saving}>Create alert rule</Button>
        </form>
      </Card>

      <Card title="Alert rules" subtitle={`${rules.length} configured`}
        actions={
          <div className="row">
            <select className="select-sm" value={filters.geofence_id} onChange={(e) => setFilters((f) => ({ ...f, geofence_id: e.target.value }))}>
              <option value="">All geofences</option>
              {geofences.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <select className="select-sm" value={filters.vehicle_id} onChange={(e) => setFilters((f) => ({ ...f, vehicle_id: e.target.value }))}>
              <option value="">All vehicles</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicle_number}</option>)}
            </select>
          </div>
        }>
        <ErrorBanner error={rulesQ.error} onRetry={rulesQ.reload} />
        {rulesQ.loading && !rulesQ.data ? <div className="center"><Spinner /></div> : rules.length === 0 ? (
          <EmptyState icon="🔕" title="No alert rules">Create a rule to start receiving live alerts.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Geofence</th><th>Vehicle</th><th>Event</th><th>Status</th><th>Created</th><th /></tr></thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.alert_id} className={r.status === 'inactive' ? 'dim' : ''}>
                    <td><strong>{r.geofence_name}</strong><div><CategoryBadge category={r.geofence_category} /></div></td>
                    <td>{r.vehicle_number || <span className="muted">All vehicles</span>}</td>
                    <td><EventBadge type={r.event_type} /></td>
                    <td>
                      <button className={`switch ${r.status === 'active' ? 'on' : ''}`} disabled={busyId === r.alert_id} onClick={() => toggle(r)} aria-label="Toggle rule">
                        <span />
                      </button>
                    </td>
                    <td className="small">{formatDateTime(r.created_at)}</td>
                    <td><button className="btn btn-ghost btn-sm danger" disabled={busyId === r.alert_id} onClick={() => remove(r)}>Delete</button></td>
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
