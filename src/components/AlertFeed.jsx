import { useAlerts } from '../context/AlertsContext';
import { CategoryBadge, EventBadge, EmptyState } from './ui';
import { fmtCoord, timeAgo } from '../utils/format';

export default function AlertFeed({ limit = 20 }) {
  const { feed } = useAlerts();
  if (!feed.length) {
    return <EmptyState icon="🔔" title="No alerts yet">Configure an alert rule, then move a vehicle across a geofence.</EmptyState>;
  }
  return (
    <ul className="feed">
      {feed.slice(0, limit).map((a) => (
        <li key={a.event_id} className={`feed-item ${a.geofence.category === 'restricted_zone' ? 'feed-danger' : ''}`}>
          <div className="feed-top">
            <strong>{a.vehicle.vehicle_number}</strong>
            <EventBadge type={a.event_type} />
            <span className="muted feed-time">{timeAgo(a.timestamp)}</span>
          </div>
          <div className="feed-body">
            {a.event_type === 'entry' ? 'Entered' : 'Exited'} <strong>{a.geofence.geofence_name}</strong>
            <CategoryBadge category={a.geofence.category} />
          </div>
          <div className="muted feed-meta">
            👤 {a.vehicle.driver_name} · 📍 {fmtCoord(a.location.latitude)}, {fmtCoord(a.location.longitude)}
          </div>
        </li>
      ))}
    </ul>
  );
}
