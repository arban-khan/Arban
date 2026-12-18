import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Edit3,
  Loader2,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { TutorFormModal } from './TutorFormModal';
import {
  deleteDemoRequest,
  deleteTutor,
  fetchAdminStats,
  fetchAllProfiles,
  updateDemoRequestStatus,
  updateTutor,
} from '../lib/api';
import type { DemoRequest, DemoStatus, Profile, Tutor } from '../types/database';

interface AdminDashboardViewProps {
  profile: Profile;
  tutors: Tutor[];
  requests: DemoRequest[];
  activeChatsCount: number;
  onTutorSaved: (tutor: Tutor, isNew: boolean) => void;
  onTutorDeleted: (id: string) => void;
  onRequestUpdated: (req: DemoRequest) => void;
  onRequestDeleted: (id: string) => void;
  onSignOut: () => void;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

export function AdminDashboardView({
  profile,
  tutors,
  requests,
  activeChatsCount,
  onTutorSaved,
  onTutorDeleted,
  onRequestUpdated,
  onRequestDeleted,
  onSignOut,
  onNotify,
}: AdminDashboardViewProps) {
  const [section, setSection] = useState<'tutors' | 'requests' | 'users'>('tutors');
  const [profilesList, setProfilesList] = useState<Profile[]>([]);
  const [stats, setStats] = useState({
    totalTutors: tutors.length,
    totalStudents: 0,
    pendingRequests: requests.filter((r) => r.status === 'Pending').length,
    activeChats: activeChatsCount,
  });
  const [loadingAdminData, setLoadingAdminData] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTutor, setEditingTutor] = useState<Tutor | null>(null);
  const [confirmDeleteTutor, setConfirmDeleteTutor] = useState<Tutor | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingAdminData(true);
    Promise.all([fetchAdminStats(), fetchAllProfiles()])
      .then(([s, allProfiles]) => {
        if (!active) return;
        setStats(s);
        setProfilesList(allProfiles);
      })
      .catch((err) => {
        if (active) {
          onNotify(err instanceof Error ? err.message : 'Failed to load admin metrics.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingAdminData(false);
      });

    return () => {
      active = false;
    };
  }, [tutors.length, requests.length, activeChatsCount]);

  const tutorAccounts = profilesList.filter((p) => p.role === 'tutor');

  const handleToggleFeatured = async (tutor: Tutor) => {
    setBusyId(tutor.id);
    try {
      const updated = await updateTutor(tutor.id, { is_featured: !tutor.is_featured });
      onTutorSaved(updated, false);
      onNotify(
        updated.is_featured ? `${updated.name} featured on Home.` : `${updated.name} unfeatured.`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update tutor.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVerified = async (tutor: Tutor) => {
    setBusyId(tutor.id);
    try {
      const updated = await updateTutor(tutor.id, { is_verified: !tutor.is_verified });
      onTutorSaved(updated, false);
      onNotify(
        updated.is_verified ? `${updated.name} verified.` : `${updated.name} verification removed.`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update tutor.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteTutor) return;
    const target = confirmDeleteTutor;
    setBusyId(target.id);
    try {
      await deleteTutor(target.id);
      onTutorDeleted(target.id);
      setConfirmDeleteTutor(null);
      onNotify(`${target.name} permanently deleted from Supabase.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestStatus = async (id: string, status: DemoStatus) => {
    setBusyId(id);
    try {
      const updated = await updateDemoRequestStatus(id, status);
      onRequestUpdated(updated);
      onNotify(`Request updated to ${status}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReq = async (id: string) => {
    setBusyId(id);
    try {
      await deleteDemoRequest(id);
      onRequestDeleted(id);
      onNotify('Demo request permanently deleted.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
            Admin Console
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Signed in as {profile.full_name} ({profile.email})
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingTutor(null);
              setFormOpen(true);
            }}
            className="h-11 px-4 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Tutor</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Tutors', value: tutors.length },
          {
            label: 'Students',
            value: loadingAdminData ? stats.totalStudents : profilesList.filter((p) => p.role === 'student').length,
          },
          {
            label: 'Pending Requests',
            value: requests.filter((r) => r.status === 'Pending').length,
          },
          { label: 'Active Chats', value: activeChatsCount },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-slate-200 p-5"
          >
            <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-950 font-mono-num">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Section Switcher */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
        {(
          [
            { id: 'tutors', label: `Tutors & Batches (${tutors.length})` },
            { id: 'requests', label: `Demo Requests (${requests.length})` },
            { id: 'users', label: `Users (${profilesList.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              section === tab.id
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tutors Management */}
      {section === 'tutors' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {tutors.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">No tutors in database</p>
              <p className="text-xs text-slate-500 mt-1">
                Click “Add Tutor” to publish your first faculty member or batch.
              </p>
            </div>
          ) : (
            tutors.map((tutor) => {
              const busy = busyId === tutor.id;
              return (
                <div
                  key={tutor.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Avatar
                      src={tutor.avatar_url}
                      name={tutor.name}
                      size="md"
                      verified={tutor.is_verified}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-slate-950">{tutor.name}</h2>
                        <span className="text-xs font-mono-num text-slate-600">
                          ${tutor.fee_amount}/{tutor.fee_unit}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">{tutor.headline}</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {tutor.subjects.join(' · ')} — {tutor.modes.join(' / ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleFeatured(tutor)}
                      className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        tutor.is_featured
                          ? 'border-indigo-900 bg-indigo-950 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{tutor.is_featured ? 'Featured' : 'Feature'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleVerified(tutor)}
                      className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        tutor.is_verified
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>{tutor.is_verified ? 'Verified' : 'Verify'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditingTutor(tutor);
                        setFormOpen(true);
                      }}
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmDeleteTutor(tutor)}
                      className="h-9 px-3 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Demo Requests Management */}
      {section === 'requests' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {requests.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">No demo requests yet.</div>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-bold text-slate-950">
                    {req.student?.full_name || 'Student'} → {req.tutor?.name || 'Tutor'}
                  </p>
                  <p className="text-xs text-slate-600">
                    {req.subject} · {req.mode} · {req.preferred_time}
                  </p>
                  {req.note && <p className="text-xs text-slate-500">{req.note}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label="Update demo status"
                    disabled={busyId === req.id}
                    value={req.status}
                    onChange={(e) => handleRequestStatus(req.id, e.target.value as DemoStatus)}
                    className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Declined">Declined</option>
                  </select>

                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => handleDeleteReq(req.id)}
                    className="h-9 px-3 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Registered Users */}
      {section === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {loadingAdminData ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading registered users...</div>
          ) : profilesList.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No user profiles found.</div>
          ) : (
            profilesList.map((u) => (
              <div key={u.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={u.avatar_url} name={u.full_name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-950 truncate">{u.full_name}</p>
                    <p className="text-xs text-slate-500 truncate">{u.email}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold text-indigo-950 capitalize flex items-center gap-1 justify-end">
                    <Users className="w-3.5 h-3.5" />
                    <span>{u.role}</span>
                  </p>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    Joined {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <TutorFormModal
        isOpen={formOpen}
        editingTutor={editingTutor}
        tutorAccounts={tutorAccounts}
        onClose={() => setFormOpen(false)}
        onSaved={onTutorSaved}
        onNotify={onNotify}
      />

      {/* Delete Confirmation Modal */}
      {confirmDeleteTutor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-950">Permanently Delete Tutor?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently remove <strong>{confirmDeleteTutor.name}</strong> and its
              linked demo requests and reviews from Supabase. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTutor(null)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDeleteTutor.id}
                onClick={handleConfirmDelete}
                className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
              >
                {busyId === confirmDeleteTutor.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
