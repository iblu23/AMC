'use client';

import { useState, useEffect } from 'react';
import { Stethoscope, Search, Clock, Activity } from 'lucide-react';
import type { WizardProcedure } from '../types';

interface ProcedureStepProps {
    selectedProcedure: WizardProcedure | null;
    onSelect: (procedure: WizardProcedure | null) => void;
    doctorId?: number;
}

interface ProcedureWithMeta extends WizardProcedure {
    priceRange?: string;
    doctorPrice?: number;
}

export function ProcedureStep({ selectedProcedure, onSelect, doctorId }: ProcedureStepProps) {
    const [procedures, setProcedures] = useState<ProcedureWithMeta[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    // Fetch procedures for the selected doctor
    useEffect(() => {
        const fetchProcedures = async () => {
            if (!doctorId) {
                setLoading(false);
                return;
            }

            try {
                // Fetch procedures assigned to this doctor
                const url = new URL('/api/procedures', window.location.origin);
                url.searchParams.set('staffId', doctorId.toString());
                url.searchParams.set('isActive', '1');

                const res = await fetch(url.toString());
                const data = await res.json();

                if (data.success) {
                    // Transform to wizard format
                    const wizardProcedures: ProcedureWithMeta[] = data.data.map((proc: {
                        id: number;
                        name: string;
                        slug: string;
                        description?: string;
                        category?: string;
                        duration?: string;
                        recoveryTime?: string;
                        imageUrl?: string;
                        seoTitle?: string;
                        seoDescription?: string;
                        seoKeywords?: string;
                        priceRange?: string;
                    }) => ({
                        id: proc.id,
                        name: proc.name,
                        slug: proc.slug,
                        description: proc.description,
                        category: proc.category,
                        duration: proc.duration,
                        recoveryTime: proc.recoveryTime,
                        imageUrl: proc.imageUrl,
                        seoTitle: proc.seoTitle,
                        seoDescription: proc.seoDescription,
                        seoKeywords: proc.seoKeywords,
                        priceRange: proc.priceRange,
                    }));
                    setProcedures(wizardProcedures);
                }
            } catch {
                // Error handled silently
            } finally {
                setLoading(false);
            }
        };
        void fetchProcedures();
    }, [doctorId]);

    // Get unique categories
    const categories = [...new Set(procedures.map((p) => p.category).filter(Boolean))];

    const filteredProcedures = procedures.filter((proc) => {
        const matchesSearch = [proc.name, proc.description, proc.category].some(
            (field) => field?.toLowerCase().includes(searchQuery.toLowerCase())
        );
        const matchesCategory = !selectedCategory || proc.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#775262]" />
            </div>
        );
    }

    if (!doctorId) {
        return (
            <div className="text-center py-12">
                <Activity className="w-12 h-12 mx-auto mb-4 text-[#E8E3E1]" />
                <p className="text-[#5A6A7E]">Please select a doctor first</p>
                <p className="text-sm text-[#8FA0B4] mt-1">
                    Procedures are filtered by the doctor&apos;s specializations
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium text-[#2D202C] mb-2">
                    Select Procedure
                </h3>
                <p className="text-sm text-[#8FA0B4]">
                    Choose the treatment or procedure. Only procedures assigned to the selected doctor are shown.
                </p>
            </div>

            {/* Search & Filter */}
            <div className="flex gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8FA0B4]" />
                    <input
                        type="text"
                        placeholder="Search procedures..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                    />
                </div>
                {categories.length > 0 && (
                    <select
                        value={selectedCategory || ''}
                        onChange={(e) => setSelectedCategory(e.target.value || null)}
                        className="px-4 py-2.5 rounded-xl border border-[#E8E3E1] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                    >
                        <option value="">All Categories</option>
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                )}
            </div>

            {/* Selected Procedure Banner */}
            {selectedProcedure && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-[#775262]/10 to-[#CEA378]/10 border border-[#775262]/20">
                    <div className="flex items-start gap-4">
                        {selectedProcedure.imageUrl ? (
                            <img
                                src={selectedProcedure.imageUrl}
                                alt={selectedProcedure.name}
                                className="w-16 h-16 rounded-lg object-cover border border-white shadow-sm"
                            />
                        ) : (
                            <div className="w-16 h-16 rounded-lg bg-[#775262] flex items-center justify-center">
                                <Stethoscope className="w-8 h-8 text-white" />
                            </div>
                        )}
                        <div className="flex-1">
                            <p className="font-medium text-[#2D202C]">{selectedProcedure.name}</p>
                            {selectedProcedure.category && (
                                <span className="inline-block px-2 py-0.5 rounded-full bg-[#F0E8EF] text-xs text-[#775262] mt-1">
                                    {selectedProcedure.category}
                                </span>
                            )}
                            {selectedProcedure.description && (
                                <p className="text-sm text-[#5A6A7E] mt-2 line-clamp-2">
                                    {selectedProcedure.description}
                                </p>
                            )}
                            <div className="flex items-center gap-4 mt-3 text-sm text-[#8FA0B4]">
                                {selectedProcedure.duration && (
                                    <span className="flex items-center gap-1">
                                        <Clock className="w-4 h-4" />
                                        {selectedProcedure.duration}
                                    </span>
                                )}
                                {selectedProcedure.recoveryTime && (
                                    <span>Recovery: {selectedProcedure.recoveryTime}</span>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={() => onSelect(null)}
                            className="text-sm text-[#775262] hover:underline"
                        >
                            Change
                        </button>
                    </div>
                </div>
            )}

            {/* Procedures Grid */}
            {!selectedProcedure && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-1">
                    {filteredProcedures.map((procedure) => (
                        <button
                            key={procedure.id}
                            onClick={() => onSelect(procedure)}
                            className="text-left p-4 rounded-xl border border-[#E8E3E1] hover:border-[#775262]/30 hover:bg-[#F9F5F3] transition-all group"
                        >
                            <div className="flex items-start gap-3">
                                {procedure.imageUrl ? (
                                    <img
                                        src={procedure.imageUrl}
                                        alt={procedure.name}
                                        className="w-10 h-10 rounded-lg object-cover border border-[#E8E3E1]"
                                    />
                                ) : (
                                    <div className="w-10 h-10 rounded-lg bg-[#F0E8EF] flex items-center justify-center">
                                        <Stethoscope className="w-5 h-5 text-[#775262]" />
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-[#2D202C] truncate">{procedure.name}</p>
                                    {procedure.category && (
                                        <p className="text-sm text-[#8FA0B4]">{procedure.category}</p>
                                    )}
                                    {procedure.duration && (
                                        <p className="text-xs text-[#775262] mt-1 flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {procedure.duration}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {filteredProcedures.length === 0 && !selectedProcedure && (
                <div className="text-center py-12">
                    <Stethoscope className="w-12 h-12 mx-auto mb-4 text-[#E8E3E1]" />
                    <p className="text-[#5A6A7E]">No procedures found for this doctor</p>
                    <p className="text-sm text-[#8FA0B4] mt-1">
                        Assign procedures to this doctor in the Staff Manager
                    </p>
                </div>
            )}
        </div>
    );
}

export default ProcedureStep;
