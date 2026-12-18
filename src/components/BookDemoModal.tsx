import React, { useEffect, useState } from 'react';
import { CalendarCheck, Loader2, X } from 'lucide-react';
import { createDemoRequest } from '../lib/api';
import type { DemoRequest, Profile, TuitionMode, Tutor } from '../types/database';

interface BookDemoModalProps {
  tutor: Tutor | null;
  profile: Profile | null;
  onClose: () => void;
  onCreated: (request: DemoRequest) => void;
  onRequireAuth: () => void;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

export function BookDemoModal({
  tutor,
  profile,
  onClose,
  onCreated,
  onRequireAuth,
  onNotify,
}: BookDemoModalProps) {
  const [subject, setSubject] = useState('');
  const [mode, setMode] = useState<TuitionMode>('Tuition Center');
  const [preferredTime, setPreferredTime] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (tutor) {
      setSubject(tutor.subjects[0] || '');
      setMode(tutor.modes[0] || 'Tuition Center');
      setPreferredTime('');
      setNote('');
    }
  }, [tutor]);

  if (!tutor) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!subject.trim() || !preferredTime.trim()) {
      onNotify('Please select a subject and preferred time.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createDemoRequest({
        student_id: profile.id,
        tutor_id: tutor.id,
        subject: subject.trim(),
        mode,
        preferred_time: preferredTime.trim(),
        note,
      });
      onCreated(created);
      onNotify(`Demo class requested with ${tutor.name}.`, 'success');
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to request demo class.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-demo-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 id="book-demo-title" className="text-lg font-bold text-slate-950">
              Request Demo Class
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              With {tutor.name} · {tutor.headline}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!profile && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>Sign in to save your demo request to your account.</span>
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold shrink-0"
              >
                Sign In
              </button>
            </div>
          )}

          <div>
            <label htmlFor="demo-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Subject
            </label>
            <select
              id="demo-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
            >
              {tutor.subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Preferred Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {tutor.modes.map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`min-h-[42px] px-2 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-indigo-950 bg-indigo-950 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="demo-time" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Preferred Day & Time
            </label>
            <input
              id="demo-time"
              type="text"
              required
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              placeholder="e.g. Tomorrow at 5:30 PM or Sat 11:00 AM"
              className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
            />
          </div>

          <div>
            <label htmlFor="demo-note" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Learning Goals / Grade Note (Optional)
            </label>
            <textarea
              id="demo-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Share current grade, upcoming exams, or specific topics..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-5 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CalendarCheck className="w-4 h-4" />
              )}
              <span>Submit Request</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
