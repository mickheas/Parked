import { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, Compass, Info, RefreshCw, CheckCircle } from 'lucide-react';
import { get } from '../lib/api';
import L from 'leaflet';

export default function FindParking() {
  const [radius, setRadius] = useState(5.0);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [selectedBuilding, setSelectedBuilding] = useState<any>(null);
  const [suggestion, setSuggestion] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [routing, setRouting] = useState(false);

  // Mock driver starting position (Addis Ababa Bole Area)
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number }>({
    lat: 9.0005,
    lng: 38.7830
  });

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const buildingMarkersRef = useRef<L.Marker[]>([]);

  const fetchNearby = async (lat = driverPos.lat, lng = driverPos.lng, rad = radius) => {
    setLoading(true);
    try {
      const data = await get(`/api/Search/nearby?Latitude=${lat}&Longitude=${lng}&RadiusInKm=${rad}`);
      setBuildings(data || []);

      // Get suggestions
      try {
        const best = await get(`/api/Search/suggestion?Latitude=${lat}&Longitude=${lng}&RadiusInKm=${rad}`);
        setSuggestion(best);
      } catch {
        setSuggestion(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Run initial fetch on mount
  useEffect(() => {
    fetchNearby();
  }, []);

  // Initialize Map
  useEffect(() => {
    if (mapContainerRef.current && !mapRef.current) {
      // Create map centered on mock location
      const map = L.map(mapContainerRef.current).setView([driverPos.lat, driverPos.lng], 14);
      mapRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      // Custom icon for Driver
      const driverIcon = L.divIcon({
        html: `<div class="w-8 h-8 rounded-full bg-blue-500 border-4 border-background flex items-center justify-center shadow-lg shadow-blue-500/30 animate-pulse"><div class="w-2 h-2 rounded-full bg-background"></div></div>`,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      // Add Driver Marker
      const driverMarker = L.marker([driverPos.lat, driverPos.lng], { icon: driverIcon, draggable: true }).addTo(map);
      markerRef.current = driverMarker;

      driverMarker.on('dragend', (e: L.DragEndEvent) => {
        const marker = e.target;
        const position = marker.getLatLng();
        setDriverPos({ lat: position.lat, lng: position.lng });
        
        // Remove polyline if exists on drag
        if (routePolylineRef.current) {
          routePolylineRef.current.remove();
          routePolylineRef.current = null;
        }
        
        // Fetch new nearby buildings
        fetchNearby(position.lat, position.lng);
      });
    }

    return () => {
      // Map cleanup on unmount
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Render Building Pins/Markers whenever buildings list changes
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear old building markers
    buildingMarkersRef.current.forEach(m => m.remove());
    buildingMarkersRef.current = [];

    // Custom icon for buildings (black parking sign letter 'P')
    const buildingIcon = L.divIcon({
      html: `<div class="w-7 h-7 rounded-lg bg-foreground border-2 border-background flex items-center justify-center shadow-lg text-[10px] font-extrabold text-background tracking-tighter">P</div>`,
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    buildings.forEach(b => {
      const marker = L.marker([b.latitude, b.longitude], { icon: buildingIcon }).addTo(mapRef.current!);
      
      marker.on('click', () => {
        setSelectedBuilding(b);
      });

      // Bind simple popup
      marker.bindPopup(`
        <div class="space-y-1 p-0.5">
          <h4 class="font-bold text-xs text-foreground">${b.name}</h4>
          <p class="text-[10px] text-muted-foreground">${b.availableSpaces} spots available</p>
          <p class="text-[10px] font-bold text-green-500">${b.pricePerHour} ETB/hr</p>
        </div>
      `);

      buildingMarkersRef.current.push(marker);
    });
  }, [buildings]);

  const handleRouteTo = async (b: any) => {
    if (!mapRef.current) return;
    setRouting(true);

    try {
      // Get route details from OpenStreetMap OSRM
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${driverPos.lng},${driverPos.lat};${b.longitude},${b.latitude}?overview=full&geometries=geojson`
      );
      if (!res.ok) throw new Error('OSRM routing request failed.');
      
      const data = await res.json();
      if (!data.routes || data.routes.length === 0) throw new Error('No route found.');

      const coordinates = data.routes[0].geometry.coordinates;
      // Convert OSRM [lon, lat] coordinates to Leaflet [lat, lon]
      const path = coordinates.map((coord: number[]) => [coord[1], coord[0]]);

      // Clear existing polyline
      if (routePolylineRef.current) {
        routePolylineRef.current.remove();
      }

      // Draw premium dark styling polyline
      const polyline = L.polyline(path, {
        color: '#000000',
        weight: 5,
        opacity: 0.85,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(mapRef.current);

      // Add a clean glow line if dark theme is active
      const rootClass = window.document.documentElement.classList;
      if (rootClass.contains('dark')) {
        polyline.setStyle({ color: '#ffffff', weight: 4, opacity: 0.9 });
      }

      routePolylineRef.current = polyline;

      // Fit map bounds to show route path
      mapRef.current.fitBounds(polyline.getBounds(), { padding: [50, 50] });
      addRouteLogs(`Commute route drawn successfully. Distance: ${(data.routes[0].distance / 1000).toFixed(1)} km`);
    } catch (err: any) {
      alert(`Routing failed: ${err.message}`);
    } finally {
      setRouting(false);
    }
  };

  const handleSuggestSpot = () => {
    if (suggestion) {
      setSelectedBuilding(suggestion);
      if (mapRef.current) {
        mapRef.current.setView([suggestion.latitude, suggestion.longitude], 15);
      }
      handleRouteTo(suggestion);
    } else {
      alert('No parking suggestions found in range.');
    }
  };

  const [routeLog, setRouteLog] = useState<string | null>(null);
  const addRouteLogs = (msg: string) => {
    setRouteLog(msg);
    setTimeout(() => setRouteLog(null), 5000);
  };

  return (
    <div className="h-[80vh] flex flex-col md:flex-row gap-6 relative animate-fade-in">
      {/* Side Details Bar */}
      <div className="w-full md:w-80 flex flex-col gap-6 shrink-0 z-10">
        <div className="bg-card/40 border border-border p-6 rounded-2xl backdrop-blur-md space-y-4">
          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Radius Search</h3>
            <p className="text-[10px] text-muted-foreground">Adjust maximum walking / driving range</p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-foreground">{radius.toFixed(1)} km</span>
            </div>
            <input
              type="range"
              min="1"
              max="20"
              step="0.5"
              value={radius}
              onChange={e => {
                setRadius(parseFloat(e.target.value));
              }}
              onMouseUp={() => fetchNearby(driverPos.lat, driverPos.lng, radius)}
              onTouchEnd={() => fetchNearby(driverPos.lat, driverPos.lng, radius)}
              className="w-full accent-foreground cursor-pointer"
            />
          </div>

          {/* Quick actions */}
          <div className="space-y-2 pt-2 border-t border-border/60">
            <button
              onClick={handleSuggestSpot}
              disabled={!suggestion}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 transition-all shadow-md"
            >
              <Compass size={14} />
              <span>Smart Spot Suggestion</span>
            </button>
            <button
              onClick={() => fetchNearby()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh Map Pins</span>
            </button>
          </div>
        </div>

        {/* Selected Building Details */}
        {selectedBuilding ? (
          <div className="bg-card/45 border border-border p-6 rounded-2xl backdrop-blur-md space-y-4 animate-slide-in">
            <div className="space-y-1">
              <h3 className="font-bold text-sm text-foreground">{selectedBuilding.name}</h3>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                <MapPin size={10} />
                <span>{selectedBuilding.address}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center p-3 rounded-xl border border-border bg-card/25">
              <div>
                <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider block">Rate</span>
                <span className="text-base font-extrabold text-foreground">{selectedBuilding.pricePerHour.toFixed(0)} ETB/hr</span>
              </div>
              <div>
                <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider block">Spots Free</span>
                <span className="text-base font-extrabold text-foreground">{selectedBuilding.availableSpaces} open</span>
              </div>
            </div>

            <button
              onClick={() => handleRouteTo(selectedBuilding)}
              disabled={routing}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold border border-border text-foreground hover:bg-muted/50 transition-all"
            >
              <Navigation size={14} className={routing ? 'animate-pulse' : ''} />
              <span>{routing ? 'Calculating Route...' : 'Navigate / Route Commute'}</span>
            </button>
          </div>
        ) : (
          <div className="bg-card/30 border border-border border-dashed p-6 rounded-2xl text-center text-xs text-muted-foreground flex-1 flex items-center justify-center">
            <div className="space-y-2">
              <Info size={20} className="mx-auto opacity-50" />
              <p>Drag the blue pin or click on a parking location to plan your route.</p>
            </div>
          </div>
        )}
      </div>

      {/* Map Picker Grid */}
      <div className="flex-1 bg-muted relative rounded-3xl overflow-hidden border border-border shadow-inner">
        {routeLog && (
          <div className="absolute top-4 left-4 z-[40] bg-card border border-border px-3 py-2 rounded-lg shadow-lg flex items-center gap-2 text-xs font-semibold animate-fade-in">
            <CheckCircle size={14} className="text-green-500" />
            <span>{routeLog}</span>
          </div>
        )}
        <div ref={mapContainerRef} className="w-full h-full min-h-[400px]" />
      </div>
    </div>
  );
}
