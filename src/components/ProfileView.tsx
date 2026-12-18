import React, { useEffect, useState } from 'react';
import { Loader2, LogOut, Plus, Save, ShieldCheck, UserCheck } from 'lucide-react';
import { Avatar } from './Avatar';
import { TutorFormModal } from './TutorFormModal';
import { updateProfile } from '../lib/api';
import type { Profile, Tutor } from '../types/database';

interface ProfileViewProps {
  profile: Profile | null;
  myTutorListing: Tutor | null;
  onProfileUpdated: (profile: Profile) => void;
  onTutorSaved: (tutor: Tutor, isNew: boolean) => void;
  onSignOut: () => void;
  onOpenAuth: () => void;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

export function ProfileView({
  profile,
  myTutorListing,
  onProfileUpdated,
  onTutorSaved,
  onSignOut,
  onOpenAuth,
  onNotify,
}: ProfileViewProps) {
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [gradeLevel, setGradeLevel] = useState(profile?.grade_level || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [tutorModalOpen, setTutorModalOpen] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setGradeLevel(profile?.grade_level || '');
    setPhone(profile?.phone || '');
    setBio(profile?.bio || '');
  }, [profile?.id, profile?.full_name, profile?.grade_level, profile?.phone, profile?.bio]);

  if (!profile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl mx-auto">
        <ShieldCheck className="w-10 h-10 text-indigo-900 mx-auto" />
        <h1 className="mt-4 text-xl font-bold text-slate-950">Your TutorConnect Account</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in or register as a Student, Tutor, or Admin to sync all requests, chats, and
          profile data permanently in Supabase.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 h-11 px-6 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-sm font-semibold transition-colors"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      onNotify('Full name is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile(profile.id, {
        full_name: fullName.trim(),
        grade_level: gradeLevel.trim() || null,
        phone: phone.trim() || null,
        bio: bio.trim() || null,
      });
      onProfileUpdated(updated);
      onNotify('Profile saved to Supabase.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar src={profile.avatar_url} name={profile.full_name} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-slate-950">{profile.full_name}</h1>
            <p className="text-xs text-slate-500">{profile.email}</p>
            <p className="mt-1 text-xs font-semibold text-indigo-950 capitalize">
              Role: {profile.role}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-2 self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {profile.role === 'tutor' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Faculty Directory Listing</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {myTutorListing
                ? `Published as "${myTutorListing.name}" · $${myTutorListing.fee_amount}/${myTutorListing.fee_unit}`
                : 'Publish your public tutor profile so students can book demos and message you.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTutorModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{myTutorListing ? 'Edit Listing' : 'Publish Tutor Profile'}</span>
          </button>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4"
      >
        <h2 className="text-base font-bold text-slate-950">Account Details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phone Number (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 014 2900"
              className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
            />
          </div>
        </div>

        {profile.role === 'student' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Class / Grade Level
            </label>
            <input
              type="text"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              placeholder="e.g. Grade 11 / A-Levels"
              className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Personal Note / Academic Goals
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Subjects of interest or preferred study schedule..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="h-11 px-5 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Profile</span>
          </button>
        </div>
      </form>

      <TutorFormModal
        isOpen={tutorModalOpen}
        editingTutor={myTutorListing}
        defaultUserId={profile.id}
        onClose={() => setTutorModalOpen(false)}
        onSaved={onTutorSaved}
        onNotify={onNotify}
      />
    </div>
  );
}
