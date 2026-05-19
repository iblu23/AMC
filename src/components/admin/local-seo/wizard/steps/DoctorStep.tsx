'use client';

import { useState, useEffect } from 'react';
import { User, Search, Stethoscope, Award } from 'lucide-react';
import type { WizardDoctor } from '../types';

interface DoctorStepProps {
    selectedDoctor: WizardDoctor | null;
    onSelect: (doctor: WizardDoctor | null) => void;
    locationId?: number;
}

type DoctorWithMeta = WizardDoctor & {
    procedureCount?: number;
    totalSurgeries?: number | null;
};

export function DoctorStep({ selectedDoctor, onSelect, locationId }: DoctorStepProps) {
    const [doctors, setDoctors] = useState<DoctorWithMeta[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Fetch doctors (only those with isDoctor flag)
    useEffect(() => {
        const fetchDoctors = async () => {
            try {
                // Fetch doctors with isDoctor flag, optionally filtered by location
                const url = new URL('/api/staff', window.location.origin);
                url.searchParams.set('isDoctor', '1');
                url.searchParams.set('isActive', '1');
                if (locationId) {
                    url.searchParams.set('locationId', locationId.toString());
                }

                const res = await fetch(url.toString());
                const data = await res.json();
                
                if (data.success) {
                    // Transform to wizard format
                    const wizardDoctors: DoctorWithMeta[] = data.data.map((staff: {
                        id: number;
                        name: string;
                        title: string;
                        specialization?: string;
                        imageUrl?: string;
                        slug: string;
                        bio?: string;
                        seoKeywords?: string;
                        totalSurgeries?: number;
                        happyPatientsPercent?: number;
                    }) => ({
                        id: staff.id,
                        name: staff.name,
                        title: staff.title,
                        specialization: staff.specialization,
                        imageUrl: staff.imageUrl,
                        slug: staff.slug,
                        bio: staff.bio,
                        seoKeywords: staff.seoKeywords,
                        totalSurgeries: staff.totalSurgeries,
                    }));
                    setDoctors(wizardDoctors);
                }
            } catch {
                // Error handled silently
            } finally {
                setLoading(false);
            }
        };
        void fetchDoctors();
    }, [locationId]);

    const filteredDoctors = doctors.filter((doc) =>
        [doc.name, doc.specialization, doc.title].some(
            (field) => field?.toLowerCase().includes(searchQuery.toLowerCase())
        )
    );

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
                    Select Doctor / Surgeon
                </h3>
                <p className="text-sm text-[#8FA0B4]">
                    Choose the specialist who performs this procedure. Only doctors with the surgeon flag are shown.
                </p>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8FA0B4]" />
                <input
                    type="text"
                    placeholder="Search doctors by name or specialization..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                />
            </div>

            {/* Selected Doctor Banner */}
            {selectedDoctor && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-[#775262]/10 to-[#CEA378]/10 border border-[#775262]/20">
                    <div className="flex items-center gap-4">
                        {selectedDoctor.imageUrl ? (
                            <img
                                src={selectedDoctor.imageUrl}
                                alt={selectedDoctor.name}
                                className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm"
                            />
                        ) : (
                            <div className="w-14 h-14 rounded-full bg-[#775262] flex items-center justify-center">
                                <User className="w-7 h-7 text-white" />
                            </div>
                        )}
                        <div>
                            <p className="font-medium text-[#2D202C]">{selectedDoctor.name}</p>
                            <p className="text-sm text-[#5A6A7E]">{selectedDoctor.specialization || selectedDoctor.title}</p>
                            {selectedDoctor.totalSurgeries && (
                                <p className="text-xs text-[#775262] mt-1">
                                    {selectedDoctor.totalSurgeries.toLocaleString()} procedures performed
                                </p>
                            )}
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

            {/* Doctors Grid */}
            {!selectedDoctor && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-1">
                    {filteredDoctors.map((doctor) => (
                        <button
                            key={doctor.id}
                            onClick={() => onSelect(doctor)}
                            className="text-left p-4 rounded-xl border border-[#E8E3E1] hover:border-[#775262]/30 hover:bg-[#F9F5F3] transition-all group"
                        >
                            <div className="flex items-center gap-3">
                                {doctor.imageUrl ? (
                                    <img
                                        src={doctor.imageUrl}
                                        alt={doctor.name}
                                        className="w-12 h-12 rounded-full object-cover border border-[#E8E3E1]"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-full bg-[#F0E8EF] flex items-center justify-center">
                                        <Stethoscope className="w-5 h-5 text-[#775262]" />
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-[#2D202C] truncate">{doctor.name}</p>
                                    <p className="text-sm text-[#8FA0B4] truncate">
                                        {doctor.specialization || doctor.title}
                                    </p>
                                    {doctor.totalSurgeries && (
                                        <div className="flex items-center gap-1 mt-1">
                                            <Award className="w-3 h-3 text-[#CEA378]" />
                                            <span className="text-xs text-[#775262]">
                                                {doctor.totalSurgeries.toLocaleString()} procedures
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {filteredDoctors.length === 0 && !selectedDoctor && (
                <div className="text-center py-12">
                    <Stethoscope className="w-12 h-12 mx-auto mb-4 text-[#E8E3E1]" />
                    <p className="text-[#5A6A7E]">No doctors found</p>
                    <p className="text-sm text-[#8FA0B4] mt-1">
                        Ensure staff have the &quot;isDoctor&quot; flag enabled
                    </p>
                </div>
            )}
        </div>
    );
}

export default DoctorStep;
