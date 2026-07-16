import { useState, useEffect, useRef } from 'react';
import { Building2, MapPin, Plus, X, HelpCircle, Layers } from 'lucide-react';
import { get, post } from '../lib/api';
import L from 'leaflet';

export default function Buildings() {
  const [buildings, setBuildings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSpaceModal, setShowSpaceModal] = useState(false);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);

  // Form states for Create Building
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('40.00');
  const [imgUrl, setImgUrl] = useState('');
  const [latitude, setLatitude] = useState<number | null>(9.0012); // Default to Addis Ababa
  const [longitude, setLongitude] = useState<number | null>(38.7845);

  // Form states for Add Spaces
  const [numSpaces, setNumSpaces] = useState('10');
  const [prefix, setPrefix] = useState('A-');

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const fetchBuildings = async () => {
    try {
      const data = await get('/api/buildings/my');
      setBuildings(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch buildings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  // Initialize/refresh Leaflet map inside the modal
  useEffect(() => {
    if (showCreateModal && mapContainerRef.current) {
      // Delay initialization slightly to let the modal transition finish
      setTimeout(() => {
        if (!mapContainerRef.current) return;

        // If map already exists, remove it first
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        const initialLat = latitude || 9.0012;
        const initialLng = longitude || 38.7845;

        // Create map
        const map = L.map(mapContainerRef.current).setView([initialLat, initialLng], 13);
        mapRef.current = map;

        // Tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        // Custom Marker Icon (calm black pin to fit logo)
        const customIcon = L.divIcon({
          html: `<div class="w-6 h-6 rounded-full bg-foreground border-2 border-background flex items-center justify-center shadow-lg shadow-black/30"><div class="w-1.5 h-1.5 rounded-full bg-background"></div></div>`,
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        // Add Marker
        const marker = L.marker([initialLat, initialLng], { icon: customIcon }).addTo(map);
        markerRef.current = marker;

        // Map Click Listener
        map.on('click', (e: L.LeafletMouseEvent) => {
          const { lat, lng } = e.latlng;
          setLatitude(parseFloat(lat.toFixed(6)));
          setLongitude(parseFloat(lng.toFixed(6)));
          marker.setLatLng(e.latlng);
        });

        // Fix leaflet map display bug
        map.invalidateSize();
      }, 200);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [showCreateModal]);

  const handleCreateBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await post('/api/buildings', {
        name,
        address,
        pricePerHour: parseFloat(price),
        imageUrl: imgUrl || 'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?w=800',
        latitude,
        longitude
      });
      setShowCreateModal(false);
      setName('');
      setAddress('');
      setPrice('40.00');
      setImgUrl('');
      setLatitude(9.0012);
      setLongitude(38.7845);
      fetchBuildings();
    } catch (err: any) {
      setError(err.message || 'Failed to register building.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateSpaces = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuildingId) return;
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await post(`/api/buildings/${selectedBuildingId}/spaces`, {
        numberOfSpaces: parseInt(numSpaces),
        prefix
      });
      setSuccessMsg('Parking spaces generated successfully!');
      setTimeout(() => {
        setShowSpaceModal(false);
        setSuccessMsg(null);
        fetchBuildings();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to generate spaces.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Registered Buildings</h2>
          <p className="text-xs text-muted-foreground">Manage locations, configuration settings, and generate parking spaces.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all shadow-lg"
        >
          <Plus size={14} />
          <span>Register Building</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive max-w-xl">
          {error}
        </div>
      )}

      {/* Buildings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {buildings.length > 0 ? (
          buildings.map(b => (
            <div key={b.id} className="bg-card/40 border border-border rounded-2xl overflow-hidden backdrop-blur-md flex flex-col group hover:border-foreground/20 transition-all">
              <div className="h-44 relative bg-muted overflow-hidden">
                <img 
                  src={b.imageUrl || 'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?w=800'} 
                  alt={b.name} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-black/60 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider">
                  {b.pricePerHour.toFixed(2)} ETB / Hr
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h3 className="font-bold text-base leading-tight text-foreground">{b.name}</h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <MapPin size={12} className="shrink-0" />
                    <span className="line-clamp-1">{b.address}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-border/60 text-center">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">Available Spots</span>
                    <span className="text-lg font-bold text-foreground">{b.availableSpaces} / {b.totalSpaces}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-muted-foreground block font-bold uppercase tracking-wider">Rate</span>
                    <span className="text-lg font-bold text-foreground">{b.pricePerHour.toFixed(0)} ETB</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedBuildingId(b.id);
                    setShowSpaceModal(true);
                  }}
                  className="mt-6 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all"
                >
                  <Layers size={12} />
                  <span>Generate Spaces</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="md:col-span-2 xl:col-span-3 p-12 text-center border border-border rounded-2xl bg-card/10">
            <Building2 className="mx-auto text-muted-foreground mb-4" size={32} />
            <h4 className="font-bold text-sm mb-1">No Buildings Registered</h4>
            <p className="text-xs text-muted-foreground mb-4">You must register a parking location before configuration.</p>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all"
            >
              <span>Add Location</span>
            </button>
          </div>
        )}
      </div>

      {/* Register Building Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-card border border-border max-w-3xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row h-[85vh] md:h-[650px]">
            {/* Left side: Form */}
            <form onSubmit={handleCreateBuilding} className="flex-1 p-6 md:p-8 overflow-y-auto space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-border">
                <h3 className="font-bold text-lg">Register Building</h3>
                <button type="button" onClick={() => setShowCreateModal(false)} className="text-muted-foreground hover:text-foreground">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Building Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bole Medhanialem Mall"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Full Address</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bole Road, Addis Ababa, Ethiopia"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground">Price per Hour (ETB)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="40.00"
                      value={price}
                      onChange={e => setPrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground">Image URL</label>
                    <input
                      type="url"
                      placeholder="Optional image url"
                      value={imgUrl}
                      onChange={e => setImgUrl(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground">Latitude</label>
                    <input
                      type="text"
                      readOnly
                      placeholder="Click on the map"
                      value={latitude !== null ? latitude : ''}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-muted/30 outline-none text-xs cursor-default"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground">Longitude</label>
                    <input
                      type="text"
                      readOnly
                      placeholder="Click on the map"
                      value={longitude !== null ? longitude : ''}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-muted/30 outline-none text-xs cursor-default"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all disabled:opacity-50"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <span>Register Building</span>}
              </button>
            </form>

            {/* Right side: Map location picker */}
            <div className="flex-1 bg-muted relative h-48 md:h-full">
              <div className="absolute top-4 left-4 z-[40] bg-card border border-border px-3 py-2 rounded-lg shadow-lg flex items-center gap-2">
                <HelpCircle size={14} className="text-muted-foreground" />
                <span className="text-[10px] font-semibold text-foreground">Click map to set coordinates</span>
              </div>
              <div ref={mapContainerRef} className="w-full h-full min-h-[200px]" />
            </div>
          </div>
        </div>
      )}

      {/* Generate spaces Modal */}
      {showSpaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-card border border-border max-w-md w-full rounded-2xl p-6 md:p-8 space-y-4 shadow-2xl relative">
            <button onClick={() => setShowSpaceModal(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
              <X size={18} />
            </button>

            <div className="space-y-1 pb-2 border-b border-border">
              <h3 className="font-bold text-lg">Generate Parking Spaces</h3>
              <p className="text-xs text-muted-foreground">Bulk create parking spots for this building.</p>
            </div>

            {successMsg && (
              <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-xs text-green-500 text-center font-semibold">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleGenerateSpaces} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Number of Spaces</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 10"
                  value={numSpaces}
                  onChange={e => setNumSpaces(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Prefix identifier</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A-"
                  value={prefix}
                  onChange={e => setPrefix(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-card/10 focus:border-foreground focus:ring-1 focus:ring-foreground outline-none text-xs transition-all"
                />
                <p className="text-[9px] text-muted-foreground">If prefix is 'A-', spaces will be generated as A-1, A-2, A-3, etc.</p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 transition-all disabled:opacity-50"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <span>Generate Spaces</span>}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Loader2(props: any) {
  return (
    <svg className={`animate-spin ${props.className || ''}`} width={props.size || 16} height={props.size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
