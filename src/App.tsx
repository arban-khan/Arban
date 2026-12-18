import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthModal } from './components/AuthModal';
import { BookDemoModal } from './components/BookDemoModal';
import { DirectoryView } from './components/DirectoryView';
import { HomeView } from './components/HomeView';
import { InboxView } from './components/InboxView';
import { Navbar } from './components/Navbar';
import { ProfileView } from './components/ProfileView';
import { RequestsView } from './components/RequestsView';
import { ToastContainer, useToast } from './components/Toast';
import { TutorDetailView } from './components/TutorDetailView';
import {
  ensureProfile,
  fetchConversations,
  fetchDemoRequests,
  fetchTutors,
  getOrCreateConversation,
} from './lib/api';
import { isSupabaseConfigured, SUPABASE_URL, supabase } from './lib/supabase';
import type {
  AppTab,
  Conversation,
  DemoRequest,
  Profile,
  TuitionMode,
  Tutor,
  UserRole,
} from './types/database';

export default function App() {
  const { toasts, showToast, dismissToast } = useToast();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null);
  const [bookingTutor, setBookingTutor] = useState<Tutor | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loadingTutors, setLoadingTutors] = useState(true);
  const [requests, setRequests] = useState<DemoRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<TuitionMode | 'All'>('All');
  const [dbError, setDbError] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingTutors(false);
      return;
    }
    setLoadingTutors(true);
    try {
      const list = await fetchTutors();
      setTutors(list);
      setDbError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect to Supabase.';
      setDbError(msg);
    } finally {
      setLoadingTutors(false);
    }
  }, []);

  const loadUserScopedData = useCallback(async (userProfile: Profile) => {
    setLoadingRequests(true);
    try {
      const [reqList, convList] = await Promise.all([
        fetchDemoRequests(userProfile),
        fetchConversations(userProfile),
      ]);
      setRequests(reqList);
      setConversations(convList);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to load account records.',
        'error'
      );
    } finally {
      setLoadingRequests(false);
    }
  }, [showToast]);

  // Initial load & Supabase Auth session listener
  useEffect(() => {
    loadDirectory();

    if (!supabase) return;

    const syncSessionUser = async () => {
      const {
        data: { session },
      } = await supabase!.auth.getSession();

      if (session?.user) {
        try {
          const loadedProfile = await ensureProfile({
            id: session.user.id,
            email: session.user.email || '',
            full_name:
              (session.user.user_metadata?.full_name as string) ||
              session.user.email?.split('@')[0] ||
              'Member',
            role: ((session.user.user_metadata?.role as UserRole) || 'student'),
            grade_level: (session.user.user_metadata?.grade_level as string) || null,
          });
          setProfile(loadedProfile);
          await loadUserScopedData(loadedProfile);
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Could not load user profile.',
            'error'
          );
        }
      }
    };

    syncSessionUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        setProfile(null);
        setRequests([]);
        setConversations([]);
        setActiveConversationId(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadDirectory, loadUserScopedData, showToast]);

  // Global Supabase Realtime subscriptions for live inbox unread badges & demo request status
  useEffect(() => {
    if (!supabase || !profile) return;

    const channel = supabase
      .channel(`user-sync:${profile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => {
          fetchConversations(profile)
            .then(setConversations)
            .catch(() => undefined);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'demo_requests' },
        () => {
          fetchDemoRequests(profile)
            .then(setRequests)
            .catch(() => undefined);
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [profile]);

  const unreadCount = useMemo(() => {
    if (!profile) return 0;
    return conversations.reduce((sum, conv) => {
      const count =
        profile.id === conv.student_id
          ? conv.student_unread_count
          : conv.tutor_unread_count;
      return sum + (count || 0);
    }, 0);
  }, [conversations, profile]);

  const myTutorListing = useMemo(() => {
    if (!profile) return null;
    return tutors.find((t) => t.user_id === profile.id) ?? null;
  }, [tutors, profile]);

  const handleAuthenticated = async (loggedInProfile: Profile) => {
    setProfile(loggedInProfile);
    await loadUserScopedData(loggedInProfile);
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
    setRequests([]);
    setConversations([]);
    setActiveConversationId(null);
    setActiveTab('home');
    showToast('Signed out.', 'info');
  };

  const handleOpenBookDemo = (tutor: Tutor) => {
    if (!isSupabaseConfigured) {
      showToast('Add your Supabase Publishable Key to book demo classes.', 'error');
      return;
    }
    setBookingTutor(tutor);
  };

  const handleMessageTutor = async (tutor: Pick<Tutor, 'id' | 'user_id' | 'name'>) => {
    if (!isSupabaseConfigured) {
      showToast('Add your Supabase Publishable Key to send messages.', 'error');
      return;
    }
    if (!profile) {
      setAuthOpen(true);
      showToast('Sign in to message tutors.', 'info');
      return;
    }

    try {
      const conv = await getOrCreateConversation(profile.id, tutor);
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conv.id);
        return exists ? prev : [conv, ...prev];
      });
      setActiveConversationId(conv.id);
      setSelectedTutor(null);
      setActiveTab('inbox');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to open chat.', 'error');
    }
  };

  const handleSelectTab = (tab: AppTab) => {
    setSelectedTutor(null);
    setActiveTab(tab);
  };

  const handleTutorSaved = (saved: Tutor, isNew: boolean) => {
    setTutors((prev) => {
      if (isNew) return [saved, ...prev];
      return prev.map((t) => (t.id === saved.id ? saved : t));
    });
    if (selectedTutor?.id === saved.id) {
      setSelectedTutor(saved);
    }
  };

  const handleTutorDeleted = (id: string) => {
    setTutors((prev) => prev.filter((t) => t.id !== id));
    setRequests((prev) => prev.filter((r) => r.tutor_id !== id));
    setConversations((prev) => prev.filter((c) => c.tutor_id !== id));
    if (selectedTutor?.id === id) {
      setSelectedTutor(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-12">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        profile={profile}
        unreadCount={unreadCount}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {!isSupabaseConfigured && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-950 space-y-1">
              <p className="font-bold">Supabase Publishable Key Needed</p>
              <p className="text-amber-900 leading-relaxed">
                Connected project URL: <span className="font-mono-num">{SUPABASE_URL}</span>. Set{' '}
                <code className="font-mono-num bg-amber-100 px-1.5 py-0.5 rounded">
                  VITE_SUPABASE_PUBLISHABLE_KEY
                </code>{' '}
                in your environment variables (or paste it into{' '}
                <code className="font-mono-num bg-amber-100 px-1.5 py-0.5 rounded">
                  src/lib/supabase.ts
                </code>
                ) and execute the SQL schema in your Supabase SQL Editor.
              </p>
            </div>
          </div>
        )}

        {dbError && isSupabaseConfigured && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-rose-900">
                <p className="font-bold">Database Sync Notice</p>
                <p className="mt-0.5">{dbError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadDirectory}
              className="h-9 px-3 rounded-lg bg-rose-900 text-white text-xs font-semibold shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {selectedTutor ? (
          <TutorDetailView
            tutor={selectedTutor}
            profile={profile}
            onBack={() => setSelectedTutor(null)}
            onBookDemo={handleOpenBookDemo}
            onMessageTutor={handleMessageTutor}
            onTutorUpdated={(updated) => handleTutorSaved(updated, false)}
            onRequireAuth={() => setAuthOpen(true)}
            onNotify={showToast}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            tutors={tutors}
            loading={loadingTutors}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedMode={selectedMode}
            onModeChange={setSelectedMode}
            onExploreDirectory={() => setActiveTab('tutors')}
            onSelectTutor={setSelectedTutor}
            onBookDemo={handleOpenBookDemo}
          />
        ) : activeTab === 'tutors' ? (
          <DirectoryView
            tutors={tutors}
            loading={loadingTutors}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedMode={selectedMode}
            onModeChange={setSelectedMode}
            onSelectTutor={setSelectedTutor}
            onBookDemo={handleOpenBookDemo}
          />
        ) : activeTab === 'inbox' ? (
          <InboxView
            profile={profile}
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelectConversation={setActiveConversationId}
            onConversationUpdated={(updated) =>
              setConversations((prev) =>
                prev
                  .map((c) => (c.id === updated.id ? updated : c))
                  .sort(
                    (a, b) =>
                      new Date(b.last_message_at).getTime() -
                      new Date(a.last_message_at).getTime()
                  )
              )
            }
            onRequireAuth={() => setAuthOpen(true)}
            onNotify={showToast}
          />
        ) : activeTab === 'requests' ? (
          <RequestsView
            profile={profile}
            requests={requests}
            loading={loadingRequests}
            onUpdateRequest={(updated) =>
              setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
            }
            onDeleteRequest={(id) =>
              setRequests((prev) => prev.filter((r) => r.id !== id))
            }
            onOpenChatWithTutor={handleMessageTutor}
            onRequireAuth={() => setAuthOpen(true)}
            onBrowseTutors={() => setActiveTab('tutors')}
            onNotify={showToast}
          />
        ) : profile?.role === 'admin' ? (
          <AdminDashboardView
            profile={profile}
            tutors={tutors}
            requests={requests}
            activeChatsCount={conversations.length}
            onTutorSaved={handleTutorSaved}
            onTutorDeleted={handleTutorDeleted}
            onRequestUpdated={(updated) =>
              setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
            }
            onRequestDeleted={(id) =>
              setRequests((prev) => prev.filter((r) => r.id !== id))
            }
            onSignOut={handleSignOut}
            onNotify={showToast}
          />
        ) : (
          <ProfileView
            profile={profile}
            myTutorListing={myTutorListing}
            onProfileUpdated={setProfile}
            onTutorSaved={handleTutorSaved}
            onSignOut={handleSignOut}
            onOpenAuth={() => setAuthOpen(true)}
            onNotify={showToast}
          />
        )}
      </main>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleAuthenticated}
        onNotify={showToast}
      />

      <BookDemoModal
        tutor={bookingTutor}
        profile={profile}
        onClose={() => setBookingTutor(null)}
        onCreated={(created) => setRequests((prev) => [created, ...prev])}
        onRequireAuth={() => {
          setBookingTutor(null);
          setAuthOpen(true);
        }}
        onNotify={showToast}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
