import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarPlus,
  Clock,
  GraduationCap,
  Loader2,
  MapPin,
  MessageSquare,
  Star,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { fetchReviewsForTutor, submitReview } from '../lib/api';
import type { Profile, Review, Tutor } from '../types/database';

interface TutorDetailViewProps {
  tutor: Tutor;
  profile: Profile | null;
  onBack: () => void;
  onBookDemo: (tutor: Tutor) => void;
  onMessageTutor: (tutor: Tutor) => void;
  onTutorUpdated: (updated: Tutor) => void;
  onRequireAuth: () => void;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

export function TutorDetailView({
  tutor,
  profile,
  onBack,
  onBookDemo,
  onMessageTutor,
  onTutorUpdated,
  onRequireAuth,
  onNotify,
}: TutorDetailViewProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingReviews(true);
    fetchReviewsForTutor(tutor.id)
      .then((rows) => {
        if (!active) return;
        setReviews(rows);
        if (profile) {
          const existing = rows.find((r) => r.student_id === profile.id);
          if (existing) {
            setRating(existing.rating);
            setComment(existing.comment);
          }
        }
      })
      .catch((err) => {
        if (active) {
          onNotify(err instanceof Error ? err.message : 'Could not load reviews.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [tutor.id, profile?.id, onNotify]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!comment.trim()) {
      onNotify('Please write a brief review comment.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { review, tutor: refreshed } = await submitReview({
        tutorId: tutor.id,
        studentId: profile.id,
        rating,
        comment,
      });

      setReviews((prev) => {
        const filtered = prev.filter((r) => r.id !== review.id && r.student_id !== review.student_id);
        return [review, ...filtered];
      });

      if (refreshed) {
        onTutorUpdated(refreshed);
      }
      onNotify('Review saved and tutor rating updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[40px] inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Directory</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Profile Column */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start gap-5">
              <Avatar
                src={tutor.avatar_url}
                name={tutor.name}
                size="xl"
                verified={tutor.is_verified}
              />

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h1 className="text-2xl font-bold text-slate-950 tracking-tight">
                    {tutor.name}
                  </h1>
                  {tutor.is_verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <BadgeCheck className="w-4 h-4" />
                      <span>Verified Tutor</span>
                    </span>
                  )}
                </div>

                <p className="text-sm font-medium text-slate-600 mt-1">{tutor.headline}</p>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(1) : 'New'}
                    {tutor.reviews_count > 0 && ` (${tutor.reviews_count} reviews)`}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>{tutor.experience_years} years teaching experience</span>
                  {tutor.location && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span>{tutor.location}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-950">About & Teaching Approach</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {tutor.bio}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500">Subjects Covered</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {tutor.subjects.join(' · ')}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500">Class / Grade Levels</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{tutor.grade_levels.join(' · ')}</span>
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500">Batch & Class Timings</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{tutor.timings}</span>
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500">Available Modes</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{tutor.modes.join(' / ')}</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Reviews & Ratings Section */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Student Reviews & Ratings</h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {tutor.reviews_count} verified reviews stored in Supabase
                </p>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-2xl font-bold text-slate-950">
                  {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(1) : '—'}
                </span>
                <span className="text-xs text-slate-500 ml-1">/ 5.0</span>
              </div>
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-800">
                  Rate your learning experience
                </label>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1.5 rounded-lg hover:bg-white transition-colors"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  profile
                    ? 'Share feedback on teaching clarity, pacing, and study materials...'
                    : 'Sign in to submit your rating and review...'
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{profile ? 'Submit Review' : 'Sign In to Review'}</span>
                </button>
              </div>
            </form>

            {loadingReviews ? (
              <div className="py-6 text-center text-xs text-slate-500">Loading reviews...</div>
            ) : reviews.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500">
                No reviews yet. Be the first student to share feedback.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={rev.student?.avatar_url}
                          name={rev.student?.full_name || 'Student'}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {rev.student?.full_name || 'Student'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {rev.student?.grade_level || 'Enrolled Student'} ·{' '}
                            {new Date(rev.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 tabular-nums text-xs font-semibold text-slate-900">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{rev.rating}.0</span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Action Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-500">Tuition Fee</p>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-slate-950 font-mono-num">
                  ${tutor.fee_amount}
                </span>
                <span className="text-sm text-slate-500">per {tutor.fee_unit}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Schedule</span>
                <span className="font-semibold text-slate-900 text-right">{tutor.timings}</span>
              </div>
              <div className="flex justify-between">
                <span>Modes</span>
                <span className="font-semibold text-slate-900 text-right">
                  {tutor.modes.join(', ')}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => onBookDemo(tutor)}
                className="w-full h-12 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Book Demo Class</span>
              </button>

              <button
                type="button"
                onClick={() => onMessageTutor(tutor)}
                className="w-full h-12 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message Tutor</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
