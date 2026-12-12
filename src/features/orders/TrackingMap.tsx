import type { LatLng } from "@zesto/shared";
import { divIcon, latLngBounds } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useMemo } from "react";
import { MapContainer, Marker, Polyline, TileLayer } from "react-leaflet";
import { cx } from "../../lib/cx";
import styles from "./TrackingMap.module.css";

const pin = (emoji: string, className?: string) =>
  divIcon({ html: `<span>${emoji}</span>`, className: cx(styles.marker, className), iconSize: [38, 38], iconAnchor: [19, 19] });
const RESTAURANT = pin("🍽️");
const HOME = pin("🏠");
const RIDER = pin("🛵", styles.rider);

interface TrackingMapProps {
  restaurant: { name: string; location: LatLng };
  home: LatLng;
  rider: { name: string; location: LatLng } | null;
}

const at = ({ lat, lng }: LatLng): [number, number] => [lat, lng];

/** Restaurant, your door and, once it's on the way, the rider, who glides between updates. */
export default function TrackingMap({ restaurant, home, rider }: TrackingMapProps) {
  // Fixed when the map opens: framing both ends keeps the rider in view the whole way.
  const bounds = useMemo(() => latLngBounds([at(restaurant.location), at(home)]), [restaurant.location, home]);

  return (
    <div className={styles.frame}>
      <MapContainer bounds={bounds} boundsOptions={{ padding: [48, 48] }} scrollWheelZoom={false} className={styles.map}>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        <Polyline positions={[at(restaurant.location), at(home)]} pathOptions={{ color: "#ff5200", weight: 3, opacity: 0.6, dashArray: "6 8" }} />
        <Marker position={at(restaurant.location)} icon={RESTAURANT} title={restaurant.name} alt={restaurant.name} keyboard={false} />
        <Marker position={at(home)} icon={HOME} title="Your address" alt="Your address" keyboard={false} />
        {rider && (
          <Marker position={at(rider.location)} icon={RIDER} title={rider.name} alt={`${rider.name}, your rider`} keyboard={false} zIndexOffset={1000} />
        )}
      </MapContainer>
    </div>
  );
}
