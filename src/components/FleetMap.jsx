import { useEffect } from 'react';
import { MapContainer, TileLayer, Polygon, Polyline, Marker, CircleMarker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { categoryMeta, VEHICLE_ICONS, fmtCoord } from '../utils/format';

const DEFAULT_CENTER = [37.7799, -122.4144];

const vehicleIcon = (type, highlighted) => L.divIcon({
  className: '',
  html: `<div class="veh-marker ${highlighted ? 'veh-marker-active' : ''}">${VEHICLE_ICONS[type] || '🚘'}</div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

function ClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick?.([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]) });
  return null;
}

/** Fits the map to all geofences/vehicles once data first appears. */
function AutoFit({ geofences, vehicles }) {
  const map = useMap();
  const key = `${geofences.length}-${vehicles.length}`;
  useEffect(() => {
    const pts = [
      ...geofences.flatMap((g) => g.coordinates),
      ...vehicles.filter((v) => v.current_location).map((v) => [v.current_location.latitude, v.current_location.longitude]),
    ];
    if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.2), { maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

/**
 * Shared map: geofence polygons, vehicle markers, optional draft polygon (drawing)
 * and an optional picked point (location updates).
 */
export default function FleetMap({
  geofences = [], vehicles = [], draft = [], pickedPoint, onMapClick,
  highlightVehicleId, height = 460, autoFit = true,
}) {
  return (
    <div className={`map-wrap ${onMapClick ? 'map-clickable' : ''}`} style={{ height }}>
      <MapContainer center={DEFAULT_CENTER} zoom={13} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {autoFit && <AutoFit geofences={geofences} vehicles={vehicles} />}
        <ClickHandler onClick={onMapClick} />

        {geofences.map((g) => {
          const { color, label } = categoryMeta(g.category);
          const restricted = g.category === 'restricted_zone';
          return (
            <Polygon key={g.id} positions={g.coordinates}
              pathOptions={{ color, fillColor: color, fillOpacity: restricted ? 0.25 : 0.15, weight: 2, dashArray: restricted ? '6 4' : null }}>
              <Tooltip sticky><strong>{g.name}</strong><br />{label}</Tooltip>
            </Polygon>
          );
        })}

        {draft.length > 0 && (
          <>
            {draft.length >= 3
              ? <Polygon positions={draft} pathOptions={{ color: '#8b5cf6', dashArray: '4 4', fillOpacity: 0.2 }} />
              : <Polyline positions={draft} pathOptions={{ color: '#8b5cf6', dashArray: '4 4' }} />}
            {draft.map((p, i) => (
              <CircleMarker key={i} center={p} radius={5} pathOptions={{ color: '#fff', fillColor: '#8b5cf6', fillOpacity: 1, weight: 2 }} />
            ))}
          </>
        )}

        {vehicles.filter((v) => v.current_location).map((v) => (
          <Marker key={v.id} position={[v.current_location.latitude, v.current_location.longitude]}
            icon={vehicleIcon(v.vehicle_type, v.id === highlightVehicleId)}>
            <Tooltip direction="top" offset={[0, -16]}>
              <strong>{v.vehicle_number}</strong><br />{v.driver_name}<br />
              {fmtCoord(v.current_location.latitude)}, {fmtCoord(v.current_location.longitude)}
            </Tooltip>
          </Marker>
        ))}

        {pickedPoint && (
          <CircleMarker center={pickedPoint} radius={9} pathOptions={{ color: '#fff', fillColor: '#8b5cf6', fillOpacity: 1, weight: 3 }}>
            <Tooltip permanent direction="top" offset={[0, -10]}>New position</Tooltip>
          </CircleMarker>
        )}
      </MapContainer>
      <div className="map-legend">
        {['delivery_zone', 'restricted_zone', 'toll_zone', 'customer_area'].map((c) => (
          <span key={c}><i style={{ background: categoryMeta(c).color }} />{categoryMeta(c).label}</span>
        ))}
      </div>
    </div>
  );
}
