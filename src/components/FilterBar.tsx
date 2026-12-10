import React, { useState } from 'react';
import { Filter, RotateCcw, ChevronDown } from 'lucide-react';
import { FilterState } from '../types/hr';
import { formatFilterSummary, hasActiveFilters } from '../utils/hrAnalytics';
import { Tactile3DButton } from './Tactile3DButton';

interface FilterBarProps {
  options: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
  };
  filters: FilterState;
  totalRecords: number;
  filteredCount: number;
  onToggleDepartment: (dept: string) => void;
  onToggleJobLevel: (level: string) => void;
  onToggleLocation: (loc: string) => void;
  onClearDimension: (dim: keyof FilterState) => void;
  onResetAll: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  options,
  filters,
  totalRecords,
  filteredCount,
  onToggleDepartment,
  onToggleJobLevel,
  onToggleLocation,
  onClearDimension,
  onResetAll,
}) => {
  const [expanded, setExpanded] = useState<boolean>(false);
  const active = hasActiveFilters(filters);

  return (
    <section
      id="filters-bar"
      aria-label="Workforce population filters"
      className="border-b border-[#D8C9FF]/12 bg-[#14132D] print:hidden"
    >
      <div className="mx-auto max-w-[1320px] px-4 py-3 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Tactile3DButton
              variant={expanded ? 'violet' : 'surface'}
              size="xs"
              onClick={() => setExpanded((v) => !v)}
            >
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  expanded ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </Tactile3DButton>

            <span className="text-xs text-[#D8C9FF]/80">
              {formatFilterSummary(filters)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-[#F5F0E8]">
              {filteredCount.toLocaleString()}{' '}
              <span className="text-[#D8C9FF]/60">/ {totalRecords.toLocaleString()} records</span>
            </span>

            {active && (
              <Tactile3DButton variant="coral" size="xs" onClick={onResetAll}>
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset Filters
              </Tactile3DButton>
            )}
          </div>
        </div>

        {expanded && (
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#D8C9FF]/10 pt-4 lg:grid-cols-3">
            {/* Department Filter */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#D8C9FF]/65">
                <span>Department</span>
                {filters.departments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onClearDimension('departments')}
                    className="text-[#9B70FF] hover:text-[#D8C9FF] cursor-pointer"
                  >
                    Select All
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Tactile3DButton
                  variant={filters.departments.length === 0 ? 'violet' : 'surface'}
                  size="xs"
                  onClick={() => onClearDimension('departments')}
                >
                  All
                </Tactile3DButton>
                {options.departments.map((dept) => {
                  const isSelected = filters.departments.includes(dept);
                  return (
                    <Tactile3DButton
                      key={dept}
                      variant={isSelected ? 'violet' : 'surface'}
                      size="xs"
                      onClick={() => onToggleDepartment(dept)}
                    >
                      {dept}
                    </Tactile3DButton>
                  );
                })}
              </div>
            </div>

            {/* Job Level Filter */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#D8C9FF]/65">
                <span>Job Level</span>
                {filters.jobLevels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onClearDimension('jobLevels')}
                    className="text-[#53DCCB] hover:text-[#F5F0E8] cursor-pointer"
                  >
                    Select All
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Tactile3DButton
                  variant={filters.jobLevels.length === 0 ? 'turquoise' : 'surface'}
                  size="xs"
                  onClick={() => onClearDimension('jobLevels')}
                >
                  All
                </Tactile3DButton>
                {options.jobLevels.map((lvl) => {
                  const isSelected = filters.jobLevels.includes(lvl);
                  return (
                    <Tactile3DButton
                      key={lvl}
                      variant={isSelected ? 'turquoise' : 'surface'}
                      size="xs"
                      onClick={() => onToggleJobLevel(lvl)}
                    >
                      {lvl}
                    </Tactile3DButton>
                  );
                })}
              </div>
            </div>

            {/* Location Filter */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#D8C9FF]/65">
                <span>Location</span>
                {filters.locations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onClearDimension('locations')}
                    className="text-[#FFB15E] hover:text-[#F5F0E8] cursor-pointer"
                  >
                    Select All
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Tactile3DButton
                  variant={filters.locations.length === 0 ? 'tangerine' : 'surface'}
                  size="xs"
                  onClick={() => onClearDimension('locations')}
                >
                  All
                </Tactile3DButton>
                {options.locations.map((loc) => {
                  const isSelected = filters.locations.includes(loc);
                  return (
                    <Tactile3DButton
                      key={loc}
                      variant={isSelected ? 'tangerine' : 'surface'}
                      size="xs"
                      onClick={() => onToggleLocation(loc)}
                    >
                      {loc}
                    </Tactile3DButton>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
