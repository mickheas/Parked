import { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, Compass, RefreshCw, CheckCircle, Sliders, Locate } from 'lucide-react';
import { get } from '../lib/api';
import L from 'leaflet';
import { Button } from '../components/Button';
import { Modal } from '../components/UI';
import { Field } from '../components/FormPrimitives';

export default function FindParking() {
  const [radius, setRadius] = useState(5.0);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [selectedBuilding, setSelectedBuilding] = useState<any>(null);
  const [suggestion, setSuggestion] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [routing, setRouting] = useState(false);
  
  // Geolocation states
  const [showFiltersModal, setShowFiltersModal] = useState(false);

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
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const fetchNearby = async (lat = driverPos.lat, lng = driverPos.lng, rad = radius) => {
    setLoading(true);
    try {
      const data = await get(`/api/Search/nearby?Latitude=${lat}&Longitude=${lng}&RadiusInKm=${rad}`);
      setBuildings(data || []);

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

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setDriverPos({ lat: latitude, lng: longitude });
          fetchNearby(latitude, longitude);
        },
        (error) => {
          console.warn("User geolocation denied or unavailable.", error);
          fetchNearby();
        }
      );
    } else {
      fetchNearby();
    }
  }, []);

  // Initialize Map
  useEffect(() => {
    if (mapContainerRef.current && !mapRef.current) {
      const map = L.map(mapContainerRef.current).setView([driverPos.lat, driverPos.lng], 14);
      mapRef.current = map;

      const isDark = document.documentElement.classList.contains('dark');
      const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

      const tiles = L.tileLayer(tileUrl, {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
      }).addTo(map);
      tileLayerRef.current = tiles;

      const driverIcon = L.divIcon({
        html: `<div class="w-8 h-8 rounded-full bg-[var(--signal)] border-4 border-[var(--void)] flex items-center justify-center shadow-lg animate-pulse"><div class="w-2 h-2 rounded-full bg-[var(--void)]"></div></div>`,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const driverMarker = L.marker([driverPos.lat, driverPos.lng], { icon: driverIcon, draggable: true }).addTo(map);
      markerRef.current = driverMarker;

      driverMarker.on('dragend', (e: L.DragEndEvent) => {
        const marker = e.target;
        const position = marker.getLatLng();
        setDriverPos({ lat: position.lat, lng: position.lng });
        
        if (routePolylineRef.current) {
          routePolylineRef.current.remove();
          routePolylineRef.current = null;
        }
        
        fetchNearby(position.lat, position.lng);
      });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([driverPos.lat, driverPos.lng]);
      mapRef.current.setView([driverPos.lat, driverPos.lng]);
    }
  }, [driverPos.lat, driverPos.lng]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (!mapRef.current || !tileLayerRef.current) return;
      const isDark = document.documentElement.classList.contains('dark');
      const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
      
      tileLayerRef.current.setUrl(tileUrl);
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    buildingMarkersRef.current.forEach(m => m.remove());
    buildingMarkersRef.current = [];

    const buildingIcon = L.divIcon({
      html: `<div class="w-7 h-7 rounded-[var(--radius-sm)] bg-[var(--ink)] border-2 border-[var(--void)] flex items-center justify-center shadow-lg text-[10px] font-extrabold text-[var(--void)] tracking-tighter hover:scale-110 transition-transform">P</div>`,
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    buildings.forEach(b => {
      const marker = L.marker([b.latitude, b.longitude], { icon: buildingIcon }).addTo(mapRef.current!);
      
      marker.on('click', () => {
        setSelectedBuilding(b);
      });

      marker.bindPopup(`
        <div class="space-y-1 p-0.5" style="color: var(--ink);">
          <h4 class="font-bold text-[12px]">${b.name}</h4>
          <p class="text-[10px]" style="color: var(--ink-muted);">${b.availableSpaces} spots available</p>
          <p class="text-[10px] font-bold" style="color: var(--vacant);">${b.pricePerHour} ETB/hr</p>
        </div>
      `);

      buildingMarkersRef.current.push(marker);
    });
  }, [buildings]);

  const handleRouteTo = async (b: any) => {
    if (!mapRef.current) return;
    setRouting(true);

    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${driverPos.lng},${driverPos.lat};${b.longitude},${b.latitude}?overview=full&geometries=geojson`
      );
      if (!res.ok) throw new Error('OSRM routing request failed.');
      
      const data = await res.json();
      if (!data.routes || data.routes.length === 0) throw new Error('No route found.');

      const coordinates = data.routes[0].geometry.coordinates;
      const path = coordinates.map((coord: number[]) => [coord[1], coord[0]]);

      if (routePolylineRef.current) {
        routePolylineRef.current.remove();
      }

      const polyline = L.polyline(path, {
        color: '#3b82f6',
        weight: 5,
        opacity: 0.85,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(mapRef.current);

      routePolylineRef.current = polyline;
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
      setShowFiltersModal(false);
    } else {
      alert('No parking suggestions found in range.');
    }
  };

  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setDriverPos({ lat: latitude, lng: longitude });
          addRouteLogs("Centering on your location.");
        },
        (error) => {
          alert(`Could not locate: ${error.message}`);
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  const [routeLog, setRouteLog] = useState<string | null>(null);
  const addRouteLogs = (msg: string) => {
    setRouteLog(msg);
    setTimeout(() => setRouteLog(null), 5000);
  };

  return (
    <div className="h-[80vh] w-full relative rounded-[var(--radius-lg)] overflow-hidden border shadow-2xl animate-fade-in" style={{ borderColor: 'var(--border)', background: 'var(--void)' }}>
      {/* Map Element */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Floating Header Log */}
      {routeLog && (
        <div className="absolute top-4 left-4 z-[40] border px-3.5 py-2 rounded-[var(--radius-md)] shadow-xl flex items-center gap-2 text-[12px] font-semibold animate-fade-in" style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}>
          <CheckCircle size={14} style={{ color: 'var(--vacant)' }} />
          <span>{routeLog}</span>
        </div>
      )}

      {/* Floating Action Controls on Top Right */}
      <div className="absolute top-4 right-4 z-[40] flex flex-col gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleLocateMe}
          icon={<Locate size={16} />}
          title="Locate Me"
          className="h-10 w-10 p-0"
        />

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowFiltersModal(true)}
          icon={<Sliders size={16} />}
          title="Search Filters"
          className="h-10 w-10 p-0"
        />

        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchNearby()}
          icon={<RefreshCw size={16} className={loading ? 'animate-spin' : ''} />}
          title="Refresh Markers"
          className="h-10 w-10 p-0"
        />
      </div>

      {/* Selected Building Details Overlay Modal */}
      <Modal
        open={!!selectedBuilding}
        onClose={() => setSelectedBuilding(null)}
        title={selectedBuilding?.name}
        description={selectedBuilding?.address}
      >
        {selectedBuilding && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-center p-3 rounded-[var(--radius-md)] border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border)' }}>
              <div>
                <span className="section-title block">Rate</span>
                <span className="text-[18px] font-bold font-mono-data" style={{ color: 'var(--ink)' }}>{selectedBuilding.pricePerHour.toFixed(0)} ETB/hr</span>
              </div>
              <div>
                <span className="section-title block">Available Spots</span>
                <span className="text-[18px] font-bold font-mono-data" style={{ color: 'var(--vacant)' }}>{selectedBuilding.availableSpaces} open</span>
              </div>
            </div>

            <Button
              variant="primary"
              fullWidth
              size="lg"
              loading={routing}
              icon={<Navigation size={15} />}
              onClick={() => handleRouteTo(selectedBuilding)}
            >
              {routing ? 'Calculating Route...' : 'Navigate / Draw Route'}
            </Button>
          </div>
        )}
      </Modal>

      {/* Search Radius & Smart Suggestions Filters Modal */}
      <Modal
        open={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        title="Search Radius & Settings"
        description="Configure search bounds and locate optimal slots."
      >
        <div className="space-y-4">
          <Field label={`Current Range: ${radius.toFixed(1)} km`}>
            <input
              type="range"
              min="1"
              max="20"
              step="0.5"
              value={radius}
              onChange={e => setRadius(parseFloat(e.target.value))}
              className="w-full cursor-pointer"
              style={{ accentColor: 'var(--ink)' }}
            />
          </Field>

          <div className="flex flex-col gap-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              size="lg"
              disabled={!suggestion}
              icon={<Compass size={14} />}
              onClick={handleSuggestSpot}
            >
              Smart Spot Suggestion
            </Button>
            
            <Button
              variant="secondary"
              fullWidth
              size="lg"
              onClick={() => {
                fetchNearby(driverPos.lat, driverPos.lng, radius);
                setShowFiltersModal(false);
              }}
            >
              Apply & Search
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
