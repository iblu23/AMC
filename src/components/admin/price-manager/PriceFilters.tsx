import { Filter, Search } from 'lucide-react';
import type { PriceCategoryInfo } from '../../../services/adminApi';

type PriceFiltersProps = {
    searchQuery: string;
    onSearchQueryChange: (value: string) => void;
    categoryFilter: string;
    onCategoryFilterChange: (value: string) => void;
    statusFilter: 'active' | 'inactive' | 'archived' | '';
    onStatusFilterChange: (value: 'active' | 'inactive' | 'archived' | '') => void;
    sortBy: 'name' | 'price' | 'category' | 'updated_at';
    sortOrder: 'asc' | 'desc';
    onSortChange: (
        sortBy: 'name' | 'price' | 'category' | 'updated_at',
        sortOrder: 'asc' | 'desc'
    ) => void;
    entriesLimit: number;
    onEntriesLimitChange: (limit: number) => void;
    categories: PriceCategoryInfo[];
};

export default function PriceFilters({
    searchQuery,
    onSearchQueryChange,
    categoryFilter,
    onCategoryFilterChange,
    statusFilter,
    onStatusFilterChange,
    sortBy,
    sortOrder,
    onSortChange,
    entriesLimit,
    onEntriesLimitChange,
    categories,
}: PriceFiltersProps) {
    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl p-4 flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
                <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                />
                <input
                    type="text"
                    placeholder="Szukaj zabiegu..."
                    value={searchQuery}
                    onChange={(event) => onSearchQueryChange(event.target.value)}
                    className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                />
            </div>
            <div className="relative">
                <Filter
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA0B4]"
                />
                <select
                    value={categoryFilter}
                    onChange={(event) => onCategoryFilterChange(event.target.value)}
                    className="pl-10 pr-8 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
                >
                    <option value="">Wszystkie kategorie</option>
                    {categories.map((category) => (
                        <option key={category.category} value={category.category}>
                            {category.category}
                        </option>
                    ))}
                </select>
            </div>
            <select
                value={statusFilter}
                aria-label="Status"
                onChange={(event) =>
                    onStatusFilterChange(
                        event.target.value as 'active' | 'inactive' | 'archived' | ''
                    )
                }
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
            >
                <option value="">Wszystkie statusy</option>
                <option value="active">Aktywne</option>
                <option value="inactive">Nieaktywne</option>
                <option value="archived">Zarchiwizowane</option>
            </select>
            <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(event) => {
                    const [nextSortBy, nextSortOrder] = event.target.value.split(':') as [
                        'name' | 'price' | 'category' | 'updated_at',
                        'asc' | 'desc',
                    ];
                    onSortChange(nextSortBy, nextSortOrder);
                }}
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
            >
                <option value="name:asc">Nazwa A-Z</option>
                <option value="name:desc">Nazwa Z-A</option>
                <option value="price:asc">Cena rosnąco</option>
                <option value="price:desc">Cena malejąco</option>
                <option value="updated_at:desc">Ostatnio zmienione</option>
                <option value="category:asc">Kategoria A-Z</option>
            </select>
            <select
                value={entriesLimit}
                onChange={(event) => onEntriesLimitChange(Number(event.target.value))}
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent appearance-none bg-white"
            >
                <option value={25}>25 / strona</option>
                <option value={50}>50 / strona</option>
                <option value={100}>100 / strona</option>
                <option value={200}>200 / strona</option>
            </select>
        </div>
    );
}
