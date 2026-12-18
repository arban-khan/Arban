import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, MessageSquare, Send } from 'lucide-react';
import { Avatar } from './Avatar';
import { supabase } from '../lib/supabase';
import { fetchMessages, markConversationRead, sendMessage } from '../lib/api';
import type { Conversation, Message, Profile } from '../types/database';

interface InboxViewProps {
  profile: Profile | null;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onConversationUpdated: (updated: Conversation) => void;
  onRequireAuth: () => void;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

export function InboxView({
  profile,
  conversations,
  activeConversationId,
  onSelectConversation,
  onConversationUpdated,
  onRequireAuth,
  onNotify,
}: InboxViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  // Load messages + mark read when active conversation changes
  useEffect(() => {
    if (!activeConversation || !profile) {
      setMessages([]);
      return;
    }

    let isMounted = true;
    setLoadingMsgs(true);

    fetchMessages(activeConversation.id)
      .then(async (rows) => {
        if (!isMounted) return;
        setMessages(rows);

        const unread =
          profile.id === activeConversation.student_id
            ? activeConversation.student_unread_count
            : activeConversation.tutor_unread_count;

        if (unread > 0) {
          await markConversationRead(activeConversation, profile);
          if (!isMounted) return;
          onConversationUpdated({
            ...activeConversation,
            student_unread_count:
              profile.id === activeConversation.student_id
                ? 0
                : activeConversation.student_unread_count,
            tutor_unread_count:
              profile.id !== activeConversation.student_id
                ? 0
                : activeConversation.tutor_unread_count,
          });
        }
      })
      .catch((err) => {
        if (isMounted) {
          onNotify(err instanceof Error ? err.message : 'Failed to load messages.', 'error');
        }
      })
      .finally(() => {
        if (isMounted) setLoadingMsgs(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeConversation?.id, profile?.id]);

  // Real-time subscription for new messages in active conversation
  useEffect(() => {
    if (!activeConversation || !profile || !supabase) return;
    const sb = supabase;

    const channel = sb
      .channel(`messages:${activeConversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeConversation.id}`,
        },
        async (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });

          if (incoming.sender_id !== profile.id) {
            try {
              await markConversationRead(activeConversation, profile);
              onConversationUpdated({
                ...activeConversation,
                last_message: incoming.body,
                last_message_at: incoming.created_at,
                student_unread_count:
                  profile.id === activeConversation.student_id
                    ? 0
                    : activeConversation.student_unread_count,
                tutor_unread_count:
                  profile.id !== activeConversation.student_id
                    ? 0
                    : activeConversation.tutor_unread_count,
              });
            } catch {
              // Silent read-sync fallback
            }
          }
        }
      )
      .subscribe();

    return () => {
      sb.removeChannel(channel);
    };
  }, [activeConversation?.id, profile?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!profile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl mx-auto">
        <MessageSquare className="w-10 h-10 text-indigo-900 mx-auto" />
        <h1 className="mt-4 text-xl font-bold text-slate-950">Real-Time Messaging Inbox</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in to chat directly with tutors, coordinate batch timings, and receive instant
          updates.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-5 h-11 px-6 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-sm font-semibold transition-colors"
        >
          Sign In to Open Inbox
        </button>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;

    setSending(true);
    const bodyText = draft;
    setDraft('');

    try {
      const sent = await sendMessage({
        conversation: activeConversation,
        senderId: profile.id,
        senderRole: profile.role,
        body: bodyText,
      });

      setMessages((prev) => {
        if (prev.some((m) => m.id === sent.id)) return prev;
        return [...prev, sent];
      });

      const isStudentSender = profile.id === activeConversation.student_id;
      onConversationUpdated({
        ...activeConversation,
        last_message: sent.body,
        last_message_at: sent.created_at,
        student_unread_count: isStudentSender ? 0 : activeConversation.student_unread_count + 1,
        tutor_unread_count: isStudentSender ? activeConversation.tutor_unread_count + 1 : 0,
      });
    } catch (err) {
      setDraft(bodyText);
      onNotify(err instanceof Error ? err.message : 'Message failed to send.', 'error');
    } finally {
      setSending(false);
    }
  };

  const getParticipantInfo = (conv: Conversation) => {
    const viewingAsStudent = profile.id === conv.student_id;
    if (viewingAsStudent) {
      return {
        name: conv.tutor?.name || 'Tutor',
        roleLabel: 'Tutor',
        avatar: conv.tutor?.avatar_url,
        unread: conv.student_unread_count,
      };
    }
    return {
      name: conv.student?.full_name || 'Student',
      roleLabel: conv.student?.role === 'admin' ? 'Admin' : 'Student',
      avatar: conv.student?.avatar_url,
      unread: conv.tutor_unread_count,
    };
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px] md:h-[calc(100vh-11rem)]">
      {/* Conversations List */}
      <aside
        className={`md:col-span-4 lg:col-span-4 border-r border-slate-200 flex flex-col ${
          activeConversation ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-100">
          <h1 className="text-lg font-bold text-slate-950">Inbox</h1>
          <p className="text-xs text-slate-500 tabular-nums">
            {conversations.length} conversation{conversations.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {conversations.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-slate-900">No messages yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Open any tutor profile and click “Message Tutor” to start a live conversation.
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const info = getParticipantInfo(conv);
              const selected = conv.id === activeConversation?.id;

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors ${
                    selected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar src={info.avatar} name={info.name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-950 truncate">
                        {info.name}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {new Date(conv.last_message_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-[11px] font-semibold text-indigo-900">
                        {info.roleLabel}
                        {profile.role === 'admin' && conv.tutor?.name
                          ? ` · Re: ${conv.tutor.name}`
                          : ''}
                      </span>
                      {info.unread > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                          {info.unread}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 truncate mt-1">
                      {conv.last_message || 'Start the conversation...'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Chat Thread */}
      <section
        className={`md:col-span-8 lg:col-span-8 flex flex-col bg-slate-50/40 ${
          activeConversation ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeConversation ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="w-10 h-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-800">Select a conversation</p>
            <p className="text-xs text-slate-500 mt-1">
              Messages sync in real time with Supabase.
            </p>
          </div>
        ) : (
          <>
            {(() => {
              const info = getParticipantInfo(activeConversation);
              return (
                <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-slate-200 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectConversation(null)}
                    aria-label="Back to conversations"
                    className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <Avatar src={info.avatar} name={info.name} size="sm" />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-950 truncate">{info.name}</h2>
                    <p className="text-[11px] text-slate-500 truncate">
                      {info.roleLabel}
                      {activeConversation.tutor?.headline
                        ? ` · ${activeConversation.tutor.headline}`
                        : ''}
                    </p>
                  </div>
                </div>
              );
            })()}

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
              {loadingMsgs ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Loading message history...
                </div>
              ) : messages.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No messages yet. Say hello and ask about timings or curriculum.
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.sender_id === profile.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isMine
                            ? 'bg-slate-900 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                      </div>
                      <span className="mt-1 text-[10px] text-slate-400 tabular-nums px-1">
                        {msg.sender?.full_name ? `${msg.sender.full_name} · ` : ''}
                        {new Date(msg.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-900/20 focus:border-indigo-900"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
                className="h-11 px-4 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
