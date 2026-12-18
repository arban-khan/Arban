import React from 'react';
import { ArrowRight, Building2, Home, Laptop, Search, ShieldCheck } from 'lucide-react';
import { TutorCard } from './TutorCard';
import type { TuitionMode, Tutor } from '../types/database';

interface HomeViewProps {
  tutors: Tutor[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedMode: TuitionMode | 'All';
  onModeChange: (mode: TuitionMode | 'All') => void;
  onExploreDirectory: () => void;
  onSelectTutor: (tutor: Tutor) => void;
  onBookDemo: (tutor: Tutor) => void;
}

const MODES: Array<TuitionMode | 'All'> = ['All', 'Tuition Center', 'Online', 'Home Tuition'];

export function HomeView({
  tutors,
  loading,
  searchQuery,
  onSearchChange,
  selectedMode,
  onModeChange,
  onExploreDirectory,
  onSelectTutor,
  onBookDemo,
}: HomeViewProps) {
  const featuredTutors = tutors
    .filter((t) => {
      const matchesMode = selectedMode === 'All' || t.modes.includes(selectedMode);
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesMode;
      const hay = [t.name, t.headline, ...t.subjects, ...t.grade_levels].join(' ').toLowerCase();
      return matchesMode && hay.includes(q);
    })
    .slice(0, 6);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onExploreDirectory();
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Tuition Center · Small-Batch & 1-on-1 Faculty</span>
              </p>

              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-950 leading-[1.15] text-balance">
                Focused mentorship for ambitious students.
              </h1>

              <p className="mt-4 text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                Search verified subject specialists across Tuition Center cohorts, live online
                sessions, and private home tuition. Book a diagnostic demo class or message a
                tutor directly.
              </p>
            </div>

            <div className="space-y-4">
              <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search Physics, Grade 11, IELTS, or tutor name..."
                    className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
                  />
                </div>
                <button
                  type="submit"
                  className="h-12 px-6 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-sm font-semibold whitespace-nowrap shrink-0 flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Find Tutors</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div
                role="group"
                aria-label="Filter by learning mode"
                className="flex flex-wrap items-center gap-1.5"
              >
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
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-slate-900">
            <img
              src="/src/assets/images/hero_tuition_campus_1797280301383.jpg"
              alt="TutorConnect Tuition Center Study Studio"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-6">
              <div className="text-white">
                <p className="text-xs font-medium text-emerald-300">Diagnostic Demo Classes</p>
                <p className="text-sm font-semibold mt-0.5">
                  Evaluate teaching fit before enrolling in a monthly batch.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Learning Formats Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-indigo-950 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-950">Tuition Center Batches</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Structured in-person studio cohorts with weekly assessments and faculty office hours.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-indigo-950 flex items-center justify-center shrink-0">
            <Laptop className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-950">Interactive Online Live</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Digital whiteboard lessons with recorded notes and direct real-time tutor messaging.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-indigo-950 flex items-center justify-center shrink-0">
            <Home className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-950">Private Home Tuition</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Vetted subject mentors visiting at scheduled timings tailored to your study plan.
            </p>
          </div>
        </div>
      </section>

      {/* Featured & Matching Tutors */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
              Featured Faculty & Batches
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Verified profiles persisted live from Supabase
            </p>
          </div>
          <button
            type="button"
            onClick={onExploreDirectory}
            className="text-xs sm:text-sm font-semibold text-indigo-900 hover:text-indigo-700 whitespace-nowrap flex items-center gap-1"
          >
            <span>View all tutors</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-slate-200 p-5 h-64 animate-pulse"
              />
            ))}
          </div>
        ) : featuredTutors.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No tutors match your current search or mode filter.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Clear your filters or sign in as Admin to add new faculty profiles.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredTutors.map((tutor) => (
              <TutorCard
                key={tutor.id}
                tutor={tutor}
                onSelect={onSelectTutor}
                onBookDemo={onBookDemo}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
