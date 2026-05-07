import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { GoogleMap, useLoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import { Search, MapPin, Navigation, Loader2, AlertCircle } from 'lucide-react';
import { Language } from '../types';
import { useTranslation } from '../lib/translations';
import { useAuth } from '../contexts/AuthContext';

const libraries: ('places')[] = ['places'];

interface Place {
    name: string;
    vicinity: string;
    geometry: { location: { lat: () => number; lng: () => number } };
    rating?: number;
    opening_hours?: { open_now?: boolean };
    place_id?: string;
}

interface NearbyDoctorsProps {
    language: Language;
}

const mapStylesConfig = [
    { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
    { featureType: 'poi.medical', elementType: 'labels', stylers: [{ visibility: 'on' }] },
    { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];

const NearbyDoctors: React.FC<NearbyDoctorsProps> = ({ language }) => {
    const t = useTranslation(language);
    const { userRole } = useAuth();
    const isHealthWorker = userRole === 'health_worker';

    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [hospitals, setHospitals] = useState<Place[]>([]);
    const [selected, setSelected] = useState<Place | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [locationError, setLocationError] = useState<string | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const mapRef = useRef<google.maps.Map | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const accent = isHealthWorker ? {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: 'text-emerald-600',
        ring: 'focus:ring-emerald-300 focus:border-emerald-400',
        card: 'hover:border-emerald-300 hover:shadow-emerald-100',
        titleHover: 'group-hover:text-emerald-700',
        userDot: '#10b981',
    } : {
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: 'text-blue-600',
        ring: 'focus:ring-blue-300 focus:border-blue-400',
        card: 'hover:border-blue-300 hover:shadow-blue-100',
        titleHover: 'group-hover:text-blue-700',
        userDot: '#2563eb',
    };

    const { isLoaded } = useLoadScript({
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
        libraries,
    });

    const onMapLoad = useCallback((map: google.maps.Map) => {
        mapRef.current = map;
    }, []);

    // Get user location
    useEffect(() => {
        navigator.geolocation.getCurrentPosition(
            (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => setLocationError('Unable to get your location. Please allow location access.')
        );
    }, []);

    // Fetch nearby hospitals
    useEffect(() => {
        if (!userLocation || !isLoaded) return;
        setIsSearching(true);
        const map = new window.google.maps.Map(document.createElement('div'));
        const service = new window.google.maps.places.PlacesService(map);
        service.nearbySearch(
            { location: userLocation, radius: 10000, type: 'hospital' },
            (results, status) => {
                setIsSearching(false);
                if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
                    setHospitals(results as unknown as Place[]);
                }
            }
        );
    }, [userLocation, isLoaded]);

    // Filter hospitals by search term
    const filteredHospitals = useMemo(() => {
        if (!searchTerm.trim()) return hospitals;
        const q = searchTerm.toLowerCase();
        return hospitals.filter(
            (h) =>
                h.name.toLowerCase().includes(q) ||
                (h.vicinity || '').toLowerCase().includes(q)
        );
    }, [hospitals, searchTerm]);

    // Pan/zoom map when filtered results change
    useEffect(() => {
        if (!mapRef.current || !isLoaded) return;

        if (!searchTerm.trim()) {
            if (userLocation) {
                mapRef.current.panTo(userLocation);
                mapRef.current.setZoom(14);
            }
            return;
        }

        if (filteredHospitals.length === 0) return;

        if (filteredHospitals.length === 1) {
            mapRef.current.panTo({
                lat: filteredHospitals[0].geometry.location.lat(),
                lng: filteredHospitals[0].geometry.location.lng(),
            });
            mapRef.current.setZoom(16);
            setSelected(filteredHospitals[0]);
        } else {
            const bounds = new window.google.maps.LatLngBounds();
            filteredHospitals.forEach((h) => {
                bounds.extend({
                    lat: h.geometry.location.lat(),
                    lng: h.geometry.location.lng(),
                });
            });
            if (userLocation) bounds.extend(userLocation);
            mapRef.current.fitBounds(bounds, 60);
            setSelected(null);
        }
    }, [filteredHospitals, searchTerm, userLocation, isLoaded]);

    // Loading states
    if (!isLoaded || (!userLocation && !locationError)) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <Loader2 size={40} className={`animate-spin ${accent.icon}`} />
                <p className="text-slate-500 font-medium">
                    {!isLoaded ? 'Loading maps...' : 'Getting your location...'}
                </p>
            </div>
        );
    }

    if (locationError) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4 p-8 text-center">
                <AlertCircle size={48} className="text-red-400" />
                <p className="text-slate-600 font-semibold">{locationError}</p>
                <p className="text-slate-400 text-sm">Please allow location access in your browser and reload.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full overflow-y-auto custom-scrollbar p-6 lg:p-8 gap-6 max-w-6xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">

            {/* Header + Search Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        🏥 {t('nearbyDoctors')}
                    </h1>
                    <p className="text-slate-500 text-sm mt-1 flex items-center gap-1">
                        <MapPin size={14} className="text-slate-400" />
                        {isSearching
                            ? 'Searching for hospitals near you...'
                            : `${filteredHospitals.length} hospital${filteredHospitals.length !== 1 ? 's' : ''} found nearby`}
                    </p>
                </div>

                <div className="relative w-full sm:w-80">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                        <Search size={18} className="text-slate-400" />
                    </div>
                    <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search hospitals by name or area..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={`w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl pl-10 pr-10 py-3 shadow-sm transition-all focus:outline-none focus:ring-2 ${accent.ring}`}
                    />
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                            title="Clear search"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>

            {/* Map */}
            <div className="rounded-2xl overflow-hidden shadow-lg border border-slate-200">
                <GoogleMap
                    zoom={14}
                    center={userLocation!}
                    mapContainerStyle={{ width: '100%', height: '420px' }}
                    onLoad={onMapLoad}
                    options={{
                        styles: mapStylesConfig,
                        zoomControl: true,
                        streetViewControl: false,
                        mapTypeControl: false,
                        fullscreenControl: true,
                    }}
                >
                    {/* User location — colored filled circle */}
                    <Marker
                        position={userLocation!}
                        icon={{
                            path: window.google.maps.SymbolPath.CIRCLE,
                            scale: 10,
                            fillColor: accent.userDot,
                            fillOpacity: 1,
                            strokeColor: '#ffffff',
                            strokeWeight: 3,
                        }}
                        title="Your Location"
                    />

                    {/* Hospital markers — green circles */}
                    {filteredHospitals.map((h, i) => (
                        <Marker
                            key={i}
                            position={{
                                lat: h.geometry.location.lat(),
                                lng: h.geometry.location.lng(),
                            }}
                            onClick={() => setSelected(h)}
                            icon={{
                                path: window.google.maps.SymbolPath.CIRCLE,
                                scale: 10,
                                fillColor: '#16a34a',
                                fillOpacity: 1,
                                strokeColor: '#ffffff',
                                strokeWeight: 2.5,
                            }}
                            title={h.name}
                        />
                    ))}

                    {/* Info window on click */}
                    {selected && (
                        <InfoWindow
                            position={{
                                lat: selected.geometry.location.lat(),
                                lng: selected.geometry.location.lng(),
                            }}
                            onCloseClick={() => setSelected(null)}
                        >
                            <div className="p-2 min-w-[180px]">
                                <p className="font-bold text-slate-900 text-sm mb-1">🏥 {selected.name}</p>
                                <p className="text-xs text-slate-500 mb-2">{selected.vicinity}</p>
                                {selected.opening_hours?.open_now !== undefined && (
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${selected.opening_hours.open_now ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                                        {selected.opening_hours.open_now ? '● Open Now' : '● Closed'}
                                    </span>
                                )}
                                {selected.rating && (
                                    <p className="text-xs text-amber-600 mt-1">⭐ {selected.rating.toFixed(1)}</p>
                                )}
                            </div>
                        </InfoWindow>
                    )}
                </GoogleMap>
            </div>

            {/* Hospital cards */}
            {filteredHospitals.length === 0 && searchTerm.trim() ? (
                <div className="flex flex-col items-center py-12 text-slate-400 gap-3">
                    <Search size={40} />
                    <p className="font-semibold text-slate-600">No hospitals match "{searchTerm}"</p>
                    <p className="text-sm">Try a different name or area.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredHospitals.map((h, i) => (
                        <button
                            key={i}
                            onClick={() => {
                                setSelected(h);
                                mapRef.current?.panTo({
                                    lat: h.geometry.location.lat(),
                                    lng: h.geometry.location.lng(),
                                });
                                mapRef.current?.setZoom(16);
                            }}
                            className={`text-left p-4 bg-white rounded-2xl shadow-sm border border-slate-100 transition-all group ${accent.card} hover:shadow-md active:scale-[0.98]`}
                        >
                            <div className="flex items-start gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 border ${accent.badge}`}>
                                    🏥
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`font-semibold text-slate-900 text-sm truncate transition-colors ${accent.titleHover}`}>
                                        {h.name}
                                    </p>
                                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                                        <Navigation size={11} className="flex-shrink-0" />
                                        {h.vicinity}
                                    </p>
                                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                                        {h.opening_hours?.open_now !== undefined && (
                                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide ${h.opening_hours.open_now ? 'text-emerald-600' : 'text-red-500'}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${h.opening_hours.open_now ? 'bg-emerald-500' : 'bg-red-400'}`} />
                                                {h.opening_hours.open_now ? 'Open' : 'Closed'}
                                            </span>
                                        )}
                                        {h.rating && (
                                            <span className="text-[10px] font-semibold text-amber-600">⭐ {h.rating.toFixed(1)}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default NearbyDoctors;