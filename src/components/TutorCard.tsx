import { BadgeCheck, Clock, MapPin, Star } from 'lucide-react';
import { Avatar } from './Avatar';
import type { Tutor } from '../types/database';

interface TutorCardProps {
  tutor: Tutor;
  onSelect: (tutor: Tutor) => void;
  onBookDemo: (tutor: Tutor) => void;
}

export function TutorCard({ tutor, onSelect, onBookDemo }: TutorCardProps) {
  const formattedRating = tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(1) : 'New';

  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between transition-all duration-150 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5">
      <div>
        <div className="flex items-start gap-3.5">
          <Avatar src={tutor.avatar_url} name={tutor.name} size="md" verified={tutor.is_verified} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-950 truncate">
                <button
                  type="button"
                  onClick={() => onSelect(tutor)}
                  className="text-left hover:text-indigo-900 transition-colors focus-visible:outline-none focus-visible:underline"
                >
                  {tutor.name}
                </button>
              </h3>
              <div className="flex items-center gap-1 shrink-0 text-xs font-semibold text-slate-900 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{formattedRating}</span>
                {tutor.reviews_count > 0 && (
                  <span className="text-slate-400 font-normal">({tutor.reviews_count})</span>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{tutor.headline}</p>

            {tutor.is_verified && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Verified Faculty</span>
                {tutor.is_featured && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-indigo-900">Featured</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Unboxed metadata lines with typographic separators */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2 text-xs text-slate-600">
          <p className="font-medium text-slate-800 line-clamp-1">
            {tutor.subjects.join(' · ')}
          </p>
          <p className="text-slate-500 line-clamp-1">
            {tutor.grade_levels.join(' · ')}
          </p>
          <div className="flex items-center gap-1.5 text-slate-500">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{tutor.timings}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{tutor.modes.join(' / ')}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <div className="text-base font-bold text-slate-950 font-mono-num">
            ${tutor.fee_amount}
            <span className="text-xs font-sans font-medium text-slate-500">/{tutor.fee_unit}</span>
          </div>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {tutor.experience_years} yrs experience
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelect(tutor)}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors"
          >
            Profile
          </button>
          <button
            type="button"
            onClick={() => onBookDemo(tutor)}
            className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold whitespace-nowrap transition-colors"
          >
            Book Demo
          </button>
        </div>
      </div>
    </article>
  );
}
