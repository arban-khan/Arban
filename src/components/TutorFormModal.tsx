import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { createTutor, updateTutor, type TutorInput } from '../lib/api';
import type { Profile, TuitionMode, Tutor } from '../types/database';

interface TutorFormModalProps {
  isOpen: boolean;
  editingTutor: Tutor | null;
  tutorAccounts?: Profile[];
  defaultUserId?: string | null;
  onClose: () => void;
  onSaved: (tutor: Tutor, isNew: boolean) => void;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

const PORTRAIT_PRESETS = [
  { label: 'Physics Faculty', url: '/src/assets/images/tutor_portrait_physics_1797280301657.jpg' },
  { label: 'Science Faculty', url: '/src/assets/images/tutor_portrait_chemistry_1797280301712.jpg' },
  { label: 'English Faculty', url: '/src/assets/images/tutor_portrait_english_1797280302502.jpg' },
  { label: 'CS Faculty', url: '/src/assets/images/tutor_portrait_cs_1797280303104.jpg' },
];

const ALL_MODES: TuitionMode[] = ['Tuition Center', 'Online', 'Home Tuition'];

export function TutorFormModal({
  isOpen,
  editingTutor,
  tutorAccounts = [],
  defaultUserId = null,
  onClose,
  onSaved,
  onNotify,
}: TutorFormModalProps) {
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(PORTRAIT_PRESETS[0].url);
  const [subjectsText, setSubjectsText] = useState('');
  const [gradesText, setGradesText] = useState('');
  const [modes, setModes] = useState<TuitionMode[]>(['Tuition Center', 'Online']);
  const [feeAmount, setFeeAmount] = useState('150');
  const [feeUnit, setFeeUnit] = useState<'month' | 'hour'>('month');
  const [timings, setTimings] = useState('Mon–Fri · 4:00 PM – 7:00 PM');
  const [location, setLocation] = useState('Main Campus Studio');
  const [experienceYears, setExperienceYears] = useState('5');
  const [bio, setBio] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [userId, setUserId] = useState<string>(defaultUserId || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTutor) {
      setName(editingTutor.name);
      setHeadline(editingTutor.headline);
      setAvatarUrl(editingTutor.avatar_url || '');
      setSubjectsText(editingTutor.subjects.join(', '));
      setGradesText(editingTutor.grade_levels.join(', '));
      setModes(editingTutor.modes.length ? editingTutor.modes : ['Tuition Center']);
      setFeeAmount(String(editingTutor.fee_amount));
      setFeeUnit(editingTutor.fee_unit);
      setTimings(editingTutor.timings);
      setLocation(editingTutor.location || '');
      setExperienceYears(String(editingTutor.experience_years));
      setBio(editingTutor.bio);
      setIsVerified(editingTutor.is_verified);
      setIsFeatured(editingTutor.is_featured);
      setUserId(editingTutor.user_id || '');
    } else {
      setName('');
      setHeadline('');
      setAvatarUrl(PORTRAIT_PRESETS[0].url);
      setSubjectsText('Mathematics, Physics');
      setGradesText('Grade 9-10, Grade 11-12');
      setModes(['Tuition Center', 'Online']);
      setFeeAmount('150');
      setFeeUnit('month');
      setTimings('Mon–Fri · 4:00 PM – 7:00 PM');
      setLocation('Main Tuition Center');
      setExperienceYears('5');
      setBio('');
      setIsVerified(true);
      setIsFeatured(false);
      setUserId(defaultUserId || '');
    }
  }, [isOpen, editingTutor, defaultUserId]);

  if (!isOpen) return null;

  const toggleMode = (m: TuitionMode) => {
    setModes((prev) =>
      prev.includes(m) ? (prev.length > 1 ? prev.filter((item) => item !== m) : prev) : [...prev, m]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const subjects = subjectsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const gradeLevels = gradesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!name.trim() || !headline.trim() || subjects.length === 0 || !bio.trim()) {
      onNotify('Please complete name, headline, subjects, and bio.', 'error');
      return;
    }

    const payload: TutorInput = {
      user_id: userId || null,
      name: name.trim(),
      headline: headline.trim(),
      avatar_url: avatarUrl.trim() || null,
      subjects,
      grade_levels: gradeLevels.length ? gradeLevels : ['All Grades'],
      modes,
      fee_amount: Number(feeAmount) || 0,
      fee_unit: feeUnit,
      timings: timings.trim() || 'Flexible Timings',
      location: location.trim() || null,
      experience_years: Math.max(1, Number(experienceYears) || 1),
      bio: bio.trim(),
      is_verified: isVerified,
      is_featured: isFeatured,
    };

    setSaving(true);
    try {
      if (editingTutor) {
        const updated = await updateTutor(editingTutor.id, payload);
        onSaved(updated, false);
        onNotify(`${updated.name} updated in Supabase.`, 'success');
      } else {
        const created = await createTutor(payload);
        onSaved(created, true);
        onNotify(`${created.name} added to Supabase directory.`, 'success');
      }
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save tutor.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutor-form-title"
    >
      <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 id="tutor-form-title" className="text-lg font-bold text-slate-950">
            {editingTutor ? 'Edit Tutor / Batch' : 'Add New Tutor / Batch'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tutor or Batch Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dr. Bilal Ahmed"
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Specialty Headline
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Senior A-Level Mathematics Mentor"
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subjects (comma-separated)
              </label>
              <input
                type="text"
                required
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                placeholder="Physics, Calculus, Mechanics"
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Grade Levels (comma-separated)
              </label>
              <input
                type="text"
                required
                value={gradesText}
                onChange={(e) => setGradesText(e.target.value)}
                placeholder="Grade 9-10, Grade 11-12"
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tuition Modes
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_MODES.map((m) => {
                const active = modes.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMode(m)}
                    className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-indigo-950 bg-indigo-950 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fee Amount ($)
              </label>
              <input
                type="number"
                min={0}
                required
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fee Unit
              </label>
              <select
                value={feeUnit}
                onChange={(e) => setFeeUnit(e.target.value as 'month' | 'hour')}
                className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              >
                <option value="month">Per Month</option>
                <option value="hour">Per Hour</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Experience (Years)
              </label>
              <input
                type="number"
                min={1}
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Batch / Class Timings
              </label>
              <input
                type="text"
                required
                value={timings}
                onChange={(e) => setTimings(e.target.value)}
                placeholder="Mon–Fri · 4:30 PM – 7:30 PM"
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Campus / Studio Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="North Campus Studio 2"
                className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Portrait Avatar
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {PORTRAIT_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setAvatarUrl(preset.url)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    avatarUrl === preset.url
                      ? 'border-indigo-900 bg-indigo-50 text-indigo-950'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="/src/assets/images/..."
              className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
            />
          </div>

          {tutorAccounts.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Link to Registered Tutor User (Optional)
              </label>
              <select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              >
                <option value="">Unlinked (Center-managed)</option>
                {tutorAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.full_name} ({acc.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Biography & Syllabus Overview
            </label>
            <textarea
              rows={3}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe teaching methodology, credentials, and batch structure..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-950 focus:ring-indigo-900"
              />
              <span>Verified Faculty Badge</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-950 focus:ring-indigo-900"
              />
              <span>Feature on Home Page</span>
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-5 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingTutor ? 'Save Changes' : 'Create Tutor'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
