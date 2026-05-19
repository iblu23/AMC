'use client';

import { useState, useEffect, useCallback } from 'react';
import { MapPin, Search, Plus, Building2 } from 'lucide-react';
import type { locations } from '@/db/schema';
import type { InferSelectModel } from 'drizzle-orm';

type Location = InferSelectModel<typeof locations>;

interface LocationStepProps {
    selectedLocation: Location | null;
    onSelect: (location: Location | null) => void;
}

interface LocationWithMeta extends Location {
    pageCount?: number;
    distanceDisplay?: string;
}

export function LocationStep({ selectedLocation, onSelect }: LocationStepProps) {
    const [locations, setLocations] = useState<LocationWithMeta[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showCreateForm, setShowCreateForm] = useState(false);

    // Fetch locations on mount
    useEffect(() => {
        const fetchLocations = async () => {
            try {
                const res = await fetch('/api/local-seo/locations?includeCounts=true');
                const data = await res.json();
                if (data.success) {
                    setLocations(data.data);
                }
            } catch {
                // Error handled silently
            } finally {
                setLoading(false);
            }
        };
        void fetchLocations();
    }, []);

    const filteredLocations = locations.filter((loc) =>
        [loc.name, loc.country, loc.region].some(
            (field) => field?.toLowerCase().includes(searchQuery.toLowerCase())
        )
    );

    const handleCreateNew = useCallback(() => {
        setShowCreateForm(true);
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#775262]" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium text-[#2D202C] mb-2">
                    Select Target Location
                </h3>
                <p className="text-sm text-[#8FA0B4]">
                    Choose the geographic area for this landing page. This determines the local SEO targeting.
                </p>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8FA0B4]" />
                <input
                    type="text"
                    placeholder="Search cities, countries, regions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                />
            </div>

            {/* Selected Location Banner */}
            {selectedLocation && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-[#775262]/10 to-[#CEA378]/10 border border-[#775262]/20">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#775262] flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <p className="font-medium text-[#2D202C]">{selectedLocation.name}</p>
                            <p className="text-sm text-[#5A6A7E]">
                                {selectedLocation.country}
                                {selectedLocation.distanceFromClinicKm && (
                                    <span className="ml-2 text-[#775262]">
                                        • {selectedLocation.distanceFromClinicKm} km from clinic
                                    </span>
                                )}
                            </p>
                        </div>
                        <button
                            onClick={() => onSelect(null)}
                            className="ml-auto text-sm text-[#775262] hover:underline"
                        >
                            Change
                        </button>
                    </div>
                </div>
            )}

            {/* Locations Grid */}
            {!selectedLocation && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto p-1">
                    {filteredLocations.map((location) => (
                        <button
                            key={location.id}
                            onClick={() => onSelect(location)}
                            className="text-left p-4 rounded-xl border border-[#E8E3E1] hover:border-[#775262]/30 hover:bg-[#F9F5F3] transition-all group"
                        >
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[#F0E8EF] flex items-center justify-center group-hover:bg-[#775262]/10">
                                    <Building2 className="w-4 h-4 text-[#775262]" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-[#2D202C] truncate">
                                        {location.name}
                                    </p>
                                    <p className="text-sm text-[#8FA0B4]">
                                        {location.country}
                                        {location.region && `, ${location.region}`}
                                    </p>
                                    {typeof location.pageCount === 'number' && (
                                        <p className="text-xs text-[#775262] mt-1">
                                            {location.pageCount} page{location.pageCount !== 1 ? 's' : ''}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </button>
                    ))}

                    {/* Create New Location Button */}
                    <button
                        onClick={handleCreateNew}
                        className="p-4 rounded-xl border border-dashed border-[#CEA378] hover:border-[#775262] hover:bg-[#F9F5F3] transition-all text-center"
                    >
                        <Plus className="w-5 h-5 mx-auto mb-2 text-[#CEA378]" />
                        <p className="text-sm font-medium text-[#775262]">Create New Location</p>
                        <p className="text-xs text-[#8FA0B4] mt-1">Add a new geographic target</p>
                    </button>
                </div>
            )}

            {filteredLocations.length === 0 && !selectedLocation && (
                <div className="text-center py-12">
                    <MapPin className="w-12 h-12 mx-auto mb-4 text-[#E8E3E1]" />
                    <p className="text-[#5A6A7E]">No locations found</p>
                    <button
                        onClick={handleCreateNew}
                        className="mt-3 text-sm text-[#775262] hover:underline"
                    >
                        Create a new location
                    </button>
                </div>
            )}
        </div>
    );
}

export default LocationStep;
