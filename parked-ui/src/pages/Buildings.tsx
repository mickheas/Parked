import { useState, useEffect, useRef } from 'react';
import { Building2, MapPin, Plus, Layers, HelpCircle } from 'lucide-react';
import { get, post } from '../lib/api';
import L from 'leaflet';
import { Button } from '../components/Button';
import { Card, Modal, LoadingPage, ErrorBanner, EmptyState, SuccessBanner } from '../components/UI';
import { Input, Field } from '../components/FormPrimitives';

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
  const [latitude, setLatitude] = useState<number | null>(9.0012);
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
      setTimeout(() => {
        if (!mapContainerRef.current) return;

        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        const initialLat = latitude || 9.0012;
        const initialLng = longitude || 38.7845;

        const map = L.map(mapContainerRef.current).setView([initialLat, initialLng], 13);
        mapRef.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        const customIcon = L.divIcon({
          html: `<div class="w-6 h-6 rounded-full bg-[var(--ink)] border-2 border-[var(--void)] flex items-center justify-center shadow-lg"><div class="w-1.5 h-1.5 rounded-full bg-[var(--void)]"></div></div>`,
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        const marker = L.marker([initialLat, initialLng], { icon: customIcon }).addTo(map);
        markerRef.current = marker;

        map.on('click', (e: L.LeafletMouseEvent) => {
          const { lat, lng } = e.latlng;
          setLatitude(parseFloat(lat.toFixed(6)));
          setLongitude(parseFloat(lng.toFixed(6)));
          marker.setLatLng(e.latlng);
        });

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

  if (loading) return <LoadingPage />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title">Registered Buildings</h2>
          <p className="page-sub">Manage locations, configuration settings, and generate parking spaces.</p>
        </div>
        <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreateModal(true)}>
          Register Building
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {/* Buildings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {buildings.length > 0 ? (
          buildings.map(b => (
            <Card key={b.id} className="p-0 overflow-hidden flex flex-col group hover:border-[var(--border-strong)] transition">
              <div className="h-44 relative overflow-hidden" style={{ background: 'var(--surface-sunken)' }}>
                <img 
                  src={b.imageUrl || 'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?w=800'} 
                  alt={b.name} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-black/70 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider">
                  {b.pricePerHour.toFixed(2)} ETB / Hr
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-[15px] leading-tight" style={{ color: 'var(--ink)' }}>{b.name}</h3>
                  <p className="text-[12px] flex items-center gap-1.5" style={{ color: 'var(--ink-muted)' }}>
                    <MapPin size={13} className="shrink-0" />
                    <span className="line-clamp-1">{b.address}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-3 divider text-center">
                  <div className="space-y-0.5">
                    <span className="section-title block">Available Spots</span>
                    <span className="text-[16px] font-bold font-mono-data" style={{ color: 'var(--ink)' }}>{b.availableSpaces} / {b.totalSpaces}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="section-title block">Rate</span>
                    <span className="text-[16px] font-bold font-mono-data" style={{ color: 'var(--ink)' }}>{b.pricePerHour.toFixed(0)} ETB</span>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  fullWidth
                  icon={<Layers size={13} />}
                  onClick={() => {
                    setSelectedBuildingId(b.id);
                    setShowSpaceModal(true);
                  }}
                >
                  Generate Spaces
                </Button>
              </div>
            </Card>
          ))
        ) : (
          <div className="md:col-span-2 xl:col-span-3">
            <Card subtle className="py-12">
              <EmptyState
                icon={<Building2 size={36} />}
                title="No Buildings Registered"
                description="You must register a parking location before configuration."
                action={
                  <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                    Add Location
                  </Button>
                }
              />
            </Card>
          </div>
        )}
      </div>

      {/* Register Building Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Register Building"
        description="Add a new property to your managed locations."
        maxWidth="max-w-3xl"
      >
        <div className="flex flex-col md:flex-row gap-6">
          <form onSubmit={handleCreateBuilding} className="flex-1 space-y-4">
            <Field label="Building Name">
              <Input
                type="text"
                required
                placeholder="e.g. Bole Medhanialem Mall"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </Field>

            <Field label="Full Address">
              <Input
                type="text"
                required
                placeholder="e.g. Bole Road, Addis Ababa, Ethiopia"
                value={address}
                onChange={e => setAddress(e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Price per Hour (ETB)">
                <Input
                  type="number"
                  step="0.01"
                  required
                  placeholder="40.00"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                />
              </Field>

              <Field label="Image URL">
                <Input
                  type="url"
                  placeholder="Optional image URL"
                  value={imgUrl}
                  onChange={e => setImgUrl(e.target.value)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude">
                <Input
                  type="text"
                  readOnly
                  placeholder="Click map"
                  value={latitude !== null ? latitude : ''}
                  className="font-mono-data cursor-default"
                />
              </Field>

              <Field label="Longitude">
                <Input
                  type="text"
                  readOnly
                  placeholder="Click map"
                  value={longitude !== null ? longitude : ''}
                  className="font-mono-data cursor-default"
                />
              </Field>
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              loading={submitting}
            >
              Register Building
            </Button>
          </form>

          {/* Map Location Picker */}
          <div className="flex-1 relative min-h-[220px] rounded-[var(--radius-md)] overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
            <div className="absolute top-3 left-3 z-[40] bg-[var(--surface)] border px-2.5 py-1.5 rounded-[var(--radius-sm)] shadow-lg flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
              <HelpCircle size={13} style={{ color: 'var(--ink-muted)' }} />
              <span className="text-[11px] font-semibold" style={{ color: 'var(--ink)' }}>Click map to pick pin</span>
            </div>
            <div ref={mapContainerRef} className="w-full h-full min-h-[220px]" />
          </div>
        </div>
      </Modal>

      {/* Generate spaces Modal */}
      <Modal
        open={showSpaceModal}
        onClose={() => setShowSpaceModal(false)}
        title="Generate Parking Spaces"
        description="Bulk create parking spots for this building."
      >
        {successMsg && <SuccessBanner message={successMsg} />}

        <form onSubmit={handleGenerateSpaces} className="space-y-4">
          <Field label="Number of Spaces">
            <Input
              type="number"
              required
              placeholder="e.g. 10"
              value={numSpaces}
              onChange={e => setNumSpaces(e.target.value)}
            />
          </Field>

          <Field
            label="Prefix Identifier"
            hint="If prefix is 'A-', spots generated will be A-1, A-2, A-3, etc."
          >
            <Input
              type="text"
              required
              placeholder="e.g. A-"
              value={prefix}
              onChange={e => setPrefix(e.target.value)}
            />
          </Field>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            loading={submitting}
          >
            Generate Spaces
          </Button>
        </form>
      </Modal>
    </div>
  );
}
