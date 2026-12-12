import { type LatLng, distanceKm } from "@zesto/shared";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useRef, useState } from "react";
import { Circle, CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { toast } from "../../components/toast/toastStore";
import styles from "./MapPinPicker.module.css";

interface MapPinPickerProps {
  value: LatLng;
  onChange: (point: LatLng) => void;
  /** At checkout: the restaurant, drawn with its delivery radius. */
  restaurant?: { name: string; location: LatLng };
  radiusKm: number;
}

/** Reports the map centre (where the pin is) whenever the map stops moving; a click moves there. */
function CenterTracker({ onChange }: { onChange: (point: LatLng) => void }) {
  const map = useMapEvents({
    moveend: () => {
      const { lat, lng } = map.getCenter();
      onChange({ lat, lng });
    },
    click: (event) => map.panTo(event.latlng),
  });
  return null;
}

/**
 * The pin stays in the middle; you move the map under it, by dragging, clicking, or (once the map
 * has focus) the arrow keys, so it works without a mouse too.
 */
export default function MapPinPicker({ value, onChange, restaurant, radiusKm }: MapPinPickerProps) {
  const mapRef = useRef<LeafletMap>(null);
  const [locating, setLocating] = useState(false);
  const km = restaurant ? distanceKm(value, restaurant.location) : null;
  const outside = km !== null && km > radiusKm;

  const locate = () => {
    if (!("geolocation" in navigator)) return toast.error("Your browser can't share your location.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        mapRef.current?.flyTo([coords.latitude, coords.longitude], 17);
      },
      () => {
        setLocating(false);
        toast.error("We couldn't get your location. Move the map to your address instead.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.frame} role="group" aria-label="Map: move it until the pin is on your building. Arrow keys pan, plus and minus zoom.">
        <MapContainer ref={mapRef} center={[value.lat, value.lng]} zoom={15} scrollWheelZoom="center" className={styles.map}>
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            maxZoom={19}
          />
          {restaurant && (
            <>
              <Circle
                center={[restaurant.location.lat, restaurant.location.lng]}
                radius={radiusKm * 1000}
                pathOptions={{ color: "#ff5200", weight: 1.5, dashArray: "6 6", fillOpacity: 0.04 }}
                interactive={false}
              />
              <CircleMarker
                center={[restaurant.location.lat, restaurant.location.lng]}
                radius={7}
                pathOptions={{ color: "#fff", weight: 2, fillColor: "#ff5200", fillOpacity: 1 }}
                interactive={false}
              />
            </>
          )}
          <CenterTracker onChange={onChange} />
        </MapContainer>
        <span className={styles.pin} aria-hidden="true" />
        <button type="button" className={styles.locate} onClick={locate} disabled={locating}>
          {locating ? "Locating…" : "◎ Use my location"}
        </button>
      </div>
      <p className={outside ? styles.warning : styles.note} aria-live="polite">
        {!restaurant || km === null
          ? "Move the map until the pin sits on your door."
          : outside
            ? `This pin is ${km.toFixed(1)} km from ${restaurant.name}, beyond its ${radiusKm} km delivery area.`
            : `${km.toFixed(1)} km from ${restaurant.name} · inside the dashed delivery area`}
      </p>
    </div>
  );
}
