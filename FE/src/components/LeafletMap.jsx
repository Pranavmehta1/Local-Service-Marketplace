import { useEffect, useRef } from 'react';
import { getServiceName } from '../utils/constants.js';

export default function LeafletMap({
  mode = 'search',
  workers = [],
  center = [30.901, 75.8573],
  zoom = 12,
  selectedPos = null,
  onSelectPosition = null,
  height = '380px',
  className = '',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    const L = window.L;
    if (!L || !containerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(containerRef.current).setView(center, zoom);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(map);
      mapRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);

      if (mode === 'booking-picker') {
        const initLatLng = selectedPos || center;
        const marker = L.marker(initLatLng, { draggable: true }).addTo(map);
        markerRef.current = marker;

        marker.on('dragend', () => {
          const p = marker.getLatLng();
          if (onSelectPosition) onSelectPosition([p.lat, p.lng]);
        });

        map.on('click', (e) => {
          marker.setLatLng(e.latlng);
          if (onSelectPosition) onSelectPosition([e.latlng.lat, e.latlng.lng]);
        });
      }
    }

    const map = mapRef.current;
    setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {}
    }, 150);

    return () => {
      // keep instance until unmount
    };
  }, []);

  // Cleanup map only on full component unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {}
        mapRef.current = null;
      }
    };
  }, []);

  // Update markers / circles when props change
  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (!L || !map) return;

    if (mode === 'search' && layerGroupRef.current) {
      const group = layerGroupRef.current;
      group.clearLayers();
      const bounds = [];

      workers.forEach((w) => {
        const lat = Number(w.lat) || 30.901;
        const lng = Number(w.lng) || 75.8573;
        const m = L.marker([lat, lng]).bindPopup(`
          <div style="font-family: Inter, sans-serif; min-width: 175px;">
            <strong style="font-size: 14px;">${w.name}</strong><br/>
            <span style="color: #0f4c81; font-size: 12px; font-weight: 600;">${getServiceName(w.category)}</span><br/>
            <div style="margin: 4px 0; font-size: 12px;">
              ★ ${w.rating ?? 'New'} · <strong>₹${w.price}</strong> · ${w.area || w.city || ''}
            </div>
            <a href="/workers/${w.id}" style="display:inline-block; background:#0f4c81; color:#fff; padding:4px 10px; border-radius:99px; text-decoration:none; font-size:12px;">View Profile</a>
          </div>
        `);
        group.addLayer(m);
        bounds.push([lat, lng]);
      });

      if (bounds.length > 0) {
        try {
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
        } catch {}
      }
    }

    if (mode === 'worker-radius' && layerGroupRef.current) {
      const group = layerGroupRef.current;
      group.clearLayers();
      const lat = Number(center[0]) || 30.901;
      const lng = Number(center[1]) || 75.8573;
      map.setView([lat, lng], 13);
      group.addLayer(L.marker([lat, lng]));
      group.addLayer(
        L.circle([lat, lng], {
          color: '#0f4c81',
          fillColor: '#0f4c81',
          fillOpacity: 0.14,
          radius: 3000,
        })
      );
    }

    if (mode === 'booking-picker' && markerRef.current && selectedPos) {
      markerRef.current.setLatLng(selectedPos);
      map.setView(selectedPos, 14);
    }
  }, [mode, workers, center[0], center[1], selectedPos?.[0], selectedPos?.[1]]);

  return (
    <div
      ref={containerRef}
      className={`rounded-4 border ${className}`}
      style={{ height, width: '100%', zIndex: 1 }}
    />
  );
}
