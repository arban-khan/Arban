import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageSquare,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { deleteDemoRequest, updateDemoRequestStatus } from '../lib/api';
import type { DemoRequest, DemoStatus, Profile, Tutor } from '../types/database';

interface RequestsViewProps {
  profile: Profile | null;
  requests: DemoRequest[];
  loading: boolean;
  onUpdateRequest: (updated: DemoRequest) => void;
  onDeleteRequest: (id: string) => void;
  onOpenChatWithTutor: (tutor: Pick<Tutor, 'id' | 'user_id' | 'name'>) => void;
  onRequireAuth: () => void;
  onBrowseTutors: () => void;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

const ALL_STATUSES: Array<DemoStatus | 'All'> = [
  'All',
  'Pending',
  'Approved',
  'Scheduled',
  'Completed',
  'Declined',
];

function StatusIndicator({ status }: { status: DemoStatus }) {
  const styles: Record<DemoStatus, { text: string; icon: typeof Clock }> = {
    Pending: { text: 'text-amber-700', icon: Clock },
    Approved: { text: 'text-emerald-700', icon: CheckCircle2 },
    Scheduled: { text: 'text-indigo-800', icon: CalendarCheck },
    Completed: { text: 'text-slate-700', icon: CheckCircle2 },
    Declined: { text: 'text-rose-700', icon: XCircle },
  };
  const { text, icon: Icon } = styles[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${text}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function RequestsView({
  profile,
  requests,
  loading,
  onUpdateRequest,
  onDeleteRequest,
  onOpenChatWithTutor,
  onRequireAuth,
  onBrowseTutors,
  onNotify,
}: RequestsViewProps) {
  const [statusFilter, setStatusFilter] = useState<DemoStatus | 'All'>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return requests;
    return requests.filter((r) => r.status === statusFilter);
  }, [requests, statusFilter]);

  if (!profile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl mx-auto">
        <CalendarCheck className="w-10 h-10 text-indigo-900 mx-auto" />
        <h1 className="mt-4 text-xl font-bold text-slate-950">Demo Class Requests</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in to track your scheduled demo classes, tutor approvals, and session notes.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-5 h-11 px-6 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-sm font-semibold transition-colors"
        >
          Sign In to Continue
        </button>
      </div>
    );
  }

  const canManageStatus = profile.role === 'admin' || profile.role === 'tutor';

  const handleStatusChange = async (id: string, nextStatus: DemoStatus) => {
    setBusyId(id);
    try {
      const updated = await updateDemoRequestStatus(id, nextStatus);
      onUpdateRequest(updated);
      onNotify(`Request updated to ${nextStatus}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteDemoRequest(id);
      onDeleteRequest(id);
      onNotify('Demo request removed permanently.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
            Demo Class Requests
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {profile.role === 'student'
              ? 'Track approval status and confirmed demo schedules'
              : 'Review and schedule incoming student demo requests'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_STATUSES.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-indigo-950 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-slate-200 h-28 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No demo requests yet</p>
          <p className="text-sm text-slate-500 mt-1">
            {profile.role === 'student'
              ? 'Explore our verified tutors and book a free diagnostic demo class.'
              : 'Incoming demo class requests from students will appear here.'}
          </p>
          {profile.role === 'student' && (
            <button
              type="button"
              onClick={onBrowseTutors}
              className="mt-4 h-10 px-5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-950 transition-colors"
            >
              Browse Tutors
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((req) => {
            const isBusy = busyId === req.id;
            const tutorName = req.tutor?.name || 'Tutor';
            const studentName = req.student?.full_name || 'Student';

            return (
              <article
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <Avatar
                    src={
                      profile.role === 'student'
                        ? req.tutor?.avatar_url
                        : req.student?.avatar_url
                    }
                    name={profile.role === 'student' ? tutorName : studentName}
                    size="md"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h2 className="text-base font-bold text-slate-950">
                        {profile.role === 'student' ? tutorName : `${studentName} → ${tutorName}`}
                      </h2>
                      <StatusIndicator status={req.status} />
                    </div>

                    <p className="text-xs font-medium text-slate-700">
                      {req.subject} · {req.mode} · {req.preferred_time}
                    </p>

                    {req.note && (
                      <p className="text-xs text-slate-500 line-clamp-2">{req.note}</p>
                    )}

                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Requested {new Date(req.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {canManageStatus && (
                    <select
                      aria-label={`Change status for ${tutorName}`}
                      disabled={isBusy}
                      value={req.status}
                      onChange={(e) => handleStatusChange(req.id, e.target.value as DemoStatus)}
                      className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Completed">Completed</option>
                      <option value="Declined">Declined</option>
                    </select>
                  )}

                  {req.tutor && profile.role === 'student' && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenChatWithTutor({
                          id: req.tutor!.id,
                          user_id: req.tutor!.user_id,
                          name: req.tutor!.name,
                        })
                      }
                      className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Message</span>
                    </button>
                  )}

                  {(profile.role === 'admin' || req.student_id === profile.id) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(req.id)}
                      aria-label="Delete demo request"
                      className="h-10 px-3 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
