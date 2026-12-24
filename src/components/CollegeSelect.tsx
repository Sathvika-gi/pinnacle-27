import { useEffect, useMemo, useRef, useState, KeyboardEvent } from 'react';
import { ChevronDown, MapPin, Search, X } from 'lucide-react';
import { engineeringColleges } from '../data/engineeringColleges.js';
import { DropdownPortal } from './DropdownPortal';

interface CollegeEntry {
  name: string;
  city: string;
}

export const OTHER_COLLEGE_OPTION = 'Other';

const COLLEGES: CollegeEntry[] = engineeringColleges;
const COLLEGE_NAME_SET = new Set(COLLEGES.map((c) => c.name.trim().toLowerCase()));
const MAX_VISIBLE_OPTIONS = 50;

export function isListedCollege(name: string): boolean {
  return COLLEGE_NAME_SET.has(name.trim().toLowerCase());
}

function getAcronym(name: string): string {
  return name
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w.length > 0 && !['of', 'and', 'for', 'the', 'in', 'at'].includes(w.toLowerCase()))
    .map((w) => w[0].toLowerCase())
    .join('');
}

const INDEXED_COLLEGES = COLLEGES.map((entry) => ({
  ...entry,
  nameLower: entry.name.toLowerCase(),
  cityLower: entry.city.toLowerCase(),
  acronym: getAcronym(entry.name),
}));

function filterColleges(query: string): CollegeEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return COLLEGES.slice(0, MAX_VISIBLE_OPTIONS);
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: { entry: CollegeEntry; score: number }[] = [];

  for (const item of INDEXED_COLLEGES) {
    const combined = `${item.nameLower} ${item.cityLower}`;
    const allTokensMatch = tokens.every(
      (t) => combined.includes(t) || (t.length >= 2 && item.acronym.startsWith(t))
    );

    if (!allTokensMatch) continue;

    let score = 100;
    if (item.nameLower === q) {
      score = 0;
    } else if (item.nameLower.startsWith(q)) {
      score = 10;
    } else if (item.acronym === q) {
      score = 15;
    } else if (item.acronym.startsWith(q)) {
      score = 20;
    } else if (tokens.every((t) => item.nameLower.includes(t))) {
      score = 30 + item.nameLower.indexOf(tokens[0]) * 0.01;
    } else if (item.cityLower.startsWith(q)) {
      score = 45;
    } else if (item.cityLower.includes(q)) {
      score = 55;
    } else {
      score = 65;
    }

    scored.push({ entry: { name: item.name, city: item.city }, score });
  }

  scored.sort((a, b) => a.score - b.score || a.entry.name.localeCompare(b.entry.name));
  return scored.slice(0, MAX_VISIBLE_OPTIONS).map((s) => s.entry);
}

interface CollegeSelectProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  hasError?: boolean;
  ariaDescribedBy?: string;
  placeholder?: string;
  className?: string;
}

export function CollegeSelect({
  id,
  value,
  onChange,
  onBlur,
  hasError = false,
  ariaDescribedBy,
  placeholder = 'Search or type college name',
  className = '',
}: CollegeSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const matches = useMemo(() => {
    if (value === OTHER_COLLEGE_OPTION) {
      return COLLEGES.slice(0, MAX_VISIBLE_OPTIONS);
    }
    return filterColleges(value);
  }, [value]);

  const selectableOptions = useMemo(
    () => [
      ...matches.map((c) => ({ type: 'college' as const, name: c.name, city: c.city })),
      {
        type: 'other' as const,
        name: OTHER_COLLEGE_OPTION,
        city: 'Enter your college name below',
      },
    ],
    [matches]
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        !dropdownRef.current?.contains(target)
      ) {
        setOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open || highlightedIndex < 0 || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-index="${highlightedIndex}"]`
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIndex]);

  const handleSelect = (name: string) => {
    onChange(name);
    setOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(selectableOptions.length > 0 ? 0 : -1);
      } else {
        setHighlightedIndex((prev) =>
          selectableOptions.length === 0 ? -1 : (prev + 1) % selectableOptions.length
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(selectableOptions.length > 0 ? selectableOptions.length - 1 : -1);
      } else {
        setHighlightedIndex((prev) =>
          selectableOptions.length === 0
            ? -1
            : (prev - 1 + selectableOptions.length) % selectableOptions.length
        );
      }
    } else if (
      e.key === 'Enter' &&
      open &&
      highlightedIndex >= 0 &&
      selectableOptions[highlightedIndex]
    ) {
      e.preventDefault();
      handleSelect(selectableOptions[highlightedIndex].name);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const listboxId = `${id}-listbox`;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[#A8A8A8]/70 absolute left-3 pointer-events-none"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={
            open && highlightedIndex >= 0 ? `${id}-opt-${highlightedIndex}` : undefined
          }
          aria-invalid={hasError}
          aria-describedby={ariaDescribedBy}
          autoComplete="off"
          required
          maxLength={120}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            setOpen(true);
            setHighlightedIndex(-1);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) setOpen(true);
            setHighlightedIndex(0);
          }}
          onBlur={() => {
            // Delay slightly so mousedown on option fires before blur validation
            window.setTimeout(() => {
              const active = document.activeElement;
              if (
                !containerRef.current?.contains(active) &&
                !dropdownRef.current?.contains(active)
              ) {
                setOpen(false);
                setHighlightedIndex(-1);
                onBlur?.();
              }
            }, 120);
          }}
          onKeyDown={handleKeyDown}
          className={`${className} pl-9 pr-14`}
        />
        <div className="absolute right-2 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Clear college name"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange('');
                setOpen(true);
                setHighlightedIndex(-1);
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-[#A8A8A8] hover:text-[#F5F5F5] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={open ? 'Close college list' : 'Open college list'}
            onMouseDown={(e) => {
              e.preventDefault();
              setOpen((prev) => !prev);
              inputRef.current?.focus();
            }}
            className="p-1 rounded-md text-[#A8A8A8] hover:text-[#F5B800] transition-colors"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      <DropdownPortal open={open} anchorRef={containerRef} dropdownRef={dropdownRef}>
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label="Engineering colleges"
          className="flex-1 min-h-0 max-h-56 overflow-y-auto py-1 divide-y divide-[#2C2C2C]/40"
        >
            {matches.length === 0 && (
              <li className="px-3.5 py-2.5 text-xs text-[#A8A8A8]">
                No matching college found. Select <span className="text-[#FFD54A] font-medium">Other</span> below to enter it manually.
              </li>
            )}
            {matches.map((college, idx) => {
              const isActive = idx === highlightedIndex;
              const isSelected = value.trim().toLowerCase() === college.name.toLowerCase();
              return (
                <li
                  key={`${college.name}-${college.city}`}
                  id={`${id}-opt-${idx}`}
                  data-index={idx}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(college.name);
                  }}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`px-3.5 py-2.5 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#F5B800]/15 text-[#FFD54A]'
                      : isSelected
                        ? 'bg-[#F5B800]/10 text-[#F5F5F5]'
                        : 'text-[#F5F5F5] hover:bg-[#0A0A0A]/80'
                  }`}
                >
                  <p className="text-xs sm:text-sm font-medium leading-snug">
                    {college.name}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#A8A8A8]">
                    <MapPin className="w-3 h-3 shrink-0 text-[#F5B800]/70" />
                    <span>{college.city}</span>
                  </p>
                </li>
              );
            })}
            {matches.length === MAX_VISIBLE_OPTIONS && (
              <li className="px-3.5 py-1.5 text-[10px] font-mono-tech uppercase tracking-wider text-[#A8A8A8]/80 text-center bg-[#0A0A0A]/50">
                Showing top {MAX_VISIBLE_OPTIONS} matches — keep typing to narrow down
              </li>
            )}
            {(() => {
              const otherIdx = matches.length;
              const isActive = otherIdx === highlightedIndex;
              const isSelected = value === OTHER_COLLEGE_OPTION;
              return (
                <li
                  key="__other__"
                  id={`${id}-opt-${otherIdx}`}
                  data-index={otherIdx}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(OTHER_COLLEGE_OPTION);
                  }}
                  onMouseEnter={() => setHighlightedIndex(otherIdx)}
                  className={`px-3.5 py-2.5 cursor-pointer transition-colors border-t border-[#2C2C2C] ${
                    isActive
                      ? 'bg-[#F5B800]/20 text-[#FFD54A]'
                      : isSelected
                        ? 'bg-[#F5B800]/15 text-[#FFD54A]'
                        : 'bg-[#0A0A0A]/60 text-[#F5F5F5] hover:bg-[#F5B800]/10 hover:text-[#FFD54A]'
                  }`}
                >
                  <p className="text-xs sm:text-sm font-semibold leading-snug">
                    Other
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#A8A8A8]">
                    My college is not in the list — enter manually
                  </p>
                </li>
              );
            })()}
          </ul>
      </DropdownPortal>
    </div>
  );
}
