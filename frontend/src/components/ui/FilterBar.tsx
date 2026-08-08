import { Search } from 'lucide-react';

// ============================================================
// FILTER BAR — Reusable filter/search bar for list views
// Used by CourseManagement, ClassManagement, etc.
// ============================================================

interface FilterOption {
  value: string;
  label: string;
}

interface FilterConfig {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  placeholder: string;
}

interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
}

export function FilterBar({ searchValue, onSearchChange, searchPlaceholder = 'Tìm kiếm...', filters = [] }: FilterBarProps) {
  return (
    <div className="flex flex-col md:flex-row gap-4 bg-surface p-4 rounded-xl border border-gray-200 shadow-md">
      <div className="flex-1 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-disabled" size={20} />
        <input
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-10 pl-10 pr-4 bg-surface border border-gray-300 rounded-lg text-on-surface text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-disabled"
          maxLength={100}
          placeholder={searchPlaceholder}
          type="text"
        />
      </div>
      {filters.length > 0 && (
        <div className="flex flex-col md:flex-row gap-4">
          {filters.map((filter, idx) => (
            <select
              key={idx}
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              className="h-10 px-3 py-2 bg-surface border border-gray-300 rounded-lg text-gray-700 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="">{filter.placeholder}</option>
              {filter.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}
        </div>
      )}
    </div>
  );
}
