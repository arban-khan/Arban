import { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { TutorCard } from './TutorCard';
import type { TuitionMode, Tutor } from '../types/database';

interface DirectoryViewProps {
  tutors: Tutor[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedMode: TuitionMode | 'All';
  onModeChange: (mode: TuitionMode | 'All') => void;
  onSelectTutor: (tutor: Tutor) => void;
  onBookDemo: (tutor: Tutor) => void;
}

const MODES: Array<TuitionMode | 'All'> = ['All', 'Tuition Center', 'Online', 'Home Tuition'];

export function DirectoryView({
  tutors,
  loading,
  searchQuery,
  onSearchChange,
  selectedMode,
  onModeChange,
  onSelectTutor,
  onBookDemo,
}: DirectoryViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'rating' | 'fee_asc'>('featured');

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    tutors.forEach((t) => t.subjects.forEach((s) => set.add(s)));
    return ['All', ...Array.from(set).sort()];
  }, [tutors]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tutors
      .filter((t) => {
        if (selectedMode !== 'All' && !t.modes.includes(selectedMode)) return false;
        if (selectedSubject !== 'All' && !t.subjects.includes(selectedSubject)) return false;
        if (!q) return true;
        const hay = [
          t.name,
          t.headline,
          t.location ?? '',
          ...t.subjects,
          ...t.grade_levels,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating_avg - a.rating_avg;
        if (sortBy === 'fee_asc') return a.fee_amount - b.fee_amount;
        if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
        return b.rating_avg - a.rating_avg;
      });
  }, [tutors, searchQuery, selectedMode, selectedSubject, sortBy]);

  const resetFilters = () => {
    onSearchChange('');
    onModeChange('All');
    setSelectedSubject('All');
    setSortBy('featured');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
            Tuition Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            Showing {filtered.length} of {tutors.length} verified tutors and batches
          </p>
        </div>

        {(searchQuery || selectedMode !== 'All' || selectedSubject !== 'All') && (
          <button
            type="button"
            onClick={resetFilters}
            className="self-start sm:self-auto min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by subject, grade/class, or tutor name..."
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
            >
              {availableSubjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj === 'All' ? 'All Subjects' : subj}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 relative">
            <div className="flex items-center gap-2 h-11 rounded-xl border border-slate-200 bg-white px-3.5">
              <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                aria-label="Sort tutors"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'rating' | 'fee_asc')}
                className="w-full bg-transparent text-sm text-slate-800 focus:outline-none"
              >
                <option value="featured">Recommended</option>
                <option value="rating">Highest Rated</option>
                <option value="fee_asc">Lowest Fee First</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {MODES.map((mode) => {
            const active = selectedMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onModeChange(mode)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-indigo-950 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                {mode === 'All' ? 'All Modes' : mode}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-slate-200 p-5 h-64 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No tutors found</p>
          <p className="text-sm text-slate-500 mt-1">
            Try adjusting your subject, learning mode, or search query.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-950 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((tutor) => (
            <TutorCard
              key={tutor.id}
              tutor={tutor}
              onSelect={onSelectTutor}
              onBookDemo={onBookDemo}
            />
          ))}
        </div>
      )}
    </div>
  );
}
