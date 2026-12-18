import { requireSupabase } from './supabase';
import type {
  Conversation,
  DemoRequest,
  DemoStatus,
  Message,
  Profile,
  Review,
  TuitionMode,
  Tutor,
  UserRole,
} from '../types/database';

export interface TutorInput {
  user_id?: string | null;
  name: string;
  headline: string;
  avatar_url?: string | null;
  subjects: string[];
  grade_levels: string[];
  modes: TuitionMode[];
  fee_amount: number;
  fee_unit: 'month' | 'hour';
  timings: string;
  location?: string | null;
  experience_years: number;
  bio: string;
  is_verified: boolean;
  is_featured: boolean;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as Profile | null;
}

export async function ensureProfile(params: {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  grade_level?: string | null;
}): Promise<Profile> {
  const sb = requireSupabase();
  const existing = await fetchProfile(params.id);
  if (existing) return existing;

  const { data, error } = await sb
    .from('profiles')
    .upsert(
      {
        id: params.id,
        email: params.email,
        full_name: params.full_name,
        role: params.role,
        grade_level: params.grade_level ?? null,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<Profile, 'full_name' | 'grade_level' | 'phone' | 'bio' | 'avatar_url'>>
): Promise<Profile> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function fetchTutors(): Promise<Tutor[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('tutors')
    .select('*')
    .order('is_featured', { ascending: false })
    .order('rating_avg', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...(row as Tutor),
    fee_amount: Number(row.fee_amount ?? 0),
    rating_avg: Number(row.rating_avg ?? 0),
    reviews_count: Number(row.reviews_count ?? 0),
    experience_years: Number(row.experience_years ?? 1),
  }));
}

export async function fetchTutorById(id: string): Promise<Tutor | null> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('tutors')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return {
    ...(data as Tutor),
    fee_amount: Number(data.fee_amount ?? 0),
    rating_avg: Number(data.rating_avg ?? 0),
    reviews_count: Number(data.reviews_count ?? 0),
    experience_years: Number(data.experience_years ?? 1),
  };
}

export async function createTutor(input: TutorInput): Promise<Tutor> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('tutors')
    .insert({
      user_id: input.user_id ?? null,
      name: input.name.trim(),
      headline: input.headline.trim(),
      avatar_url: input.avatar_url || null,
      subjects: input.subjects,
      grade_levels: input.grade_levels,
      modes: input.modes,
      fee_amount: input.fee_amount,
      fee_unit: input.fee_unit,
      timings: input.timings.trim(),
      location: input.location?.trim() || null,
      experience_years: input.experience_years,
      bio: input.bio.trim(),
      is_verified: input.is_verified,
      is_featured: input.is_featured,
    })
    .select('*')
    .single();

  if (error) throw error;
  return {
    ...(data as Tutor),
    fee_amount: Number(data.fee_amount ?? 0),
    rating_avg: Number(data.rating_avg ?? 0),
    reviews_count: Number(data.reviews_count ?? 0),
  };
}

export async function updateTutor(id: string, updates: Partial<TutorInput>): Promise<Tutor> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('tutors')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;
  return {
    ...(data as Tutor),
    fee_amount: Number(data.fee_amount ?? 0),
    rating_avg: Number(data.rating_avg ?? 0),
    reviews_count: Number(data.reviews_count ?? 0),
  };
}

export async function deleteTutor(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('tutors').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchDemoRequests(profile: Profile): Promise<DemoRequest[]> {
  const sb = requireSupabase();
  let query = sb
    .from('demo_requests')
    .select(
      `
      *,
      student:profiles!demo_requests_student_id_fkey(id, full_name, email, grade_level, avatar_url),
      tutor:tutors!demo_requests_tutor_id_fkey(id, name, headline, avatar_url, subjects, user_id)
    `
    )
    .order('created_at', { ascending: false });

  if (profile.role === 'student') {
    query = query.eq('student_id', profile.id);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as DemoRequest[];
}

export async function createDemoRequest(params: {
  student_id: string;
  tutor_id: string;
  subject: string;
  mode: TuitionMode;
  preferred_time: string;
  note?: string;
}): Promise<DemoRequest> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('demo_requests')
    .insert({
      student_id: params.student_id,
      tutor_id: params.tutor_id,
      subject: params.subject,
      mode: params.mode,
      preferred_time: params.preferred_time.trim(),
      note: params.note?.trim() || null,
      status: 'Pending',
    })
    .select(
      `
      *,
      student:profiles!demo_requests_student_id_fkey(id, full_name, email, grade_level, avatar_url),
      tutor:tutors!demo_requests_tutor_id_fkey(id, name, headline, avatar_url, subjects, user_id)
    `
    )
    .single();

  if (error) throw error;
  return data as DemoRequest;
}

export async function updateDemoRequestStatus(id: string, status: DemoStatus): Promise<DemoRequest> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('demo_requests')
    .update({ status })
    .eq('id', id)
    .select(
      `
      *,
      student:profiles!demo_requests_student_id_fkey(id, full_name, email, grade_level, avatar_url),
      tutor:tutors!demo_requests_tutor_id_fkey(id, name, headline, avatar_url, subjects, user_id)
    `
    )
    .single();

  if (error) throw error;
  return data as DemoRequest;
}

export async function deleteDemoRequest(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('demo_requests').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchConversations(profile: Profile): Promise<Conversation[]> {
  const sb = requireSupabase();
  let query = sb
    .from('conversations')
    .select(
      `
      *,
      student:profiles!conversations_student_id_fkey(id, full_name, email, role, avatar_url),
      tutor:tutors!conversations_tutor_id_fkey(id, name, headline, avatar_url, user_id)
    `
    )
    .order('last_message_at', { ascending: false });

  if (profile.role === 'student') {
    query = query.eq('student_id', profile.id);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Conversation[];
}

export async function getOrCreateConversation(
  studentId: string,
  tutor: Pick<Tutor, 'id' | 'user_id'>
): Promise<Conversation> {
  const sb = requireSupabase();
  const { data: existing, error: fetchError } = await sb
    .from('conversations')
    .select(
      `
      *,
      student:profiles!conversations_student_id_fkey(id, full_name, email, role, avatar_url),
      tutor:tutors!conversations_tutor_id_fkey(id, name, headline, avatar_url, user_id)
    `
    )
    .eq('student_id', studentId)
    .eq('tutor_id', tutor.id)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (existing) return existing as Conversation;

  const { data: created, error: insertError } = await sb
    .from('conversations')
    .insert({
      student_id: studentId,
      tutor_id: tutor.id,
      tutor_user_id: tutor.user_id ?? null,
      last_message: null,
      last_message_at: new Date().toISOString(),
    })
    .select(
      `
      *,
      student:profiles!conversations_student_id_fkey(id, full_name, email, role, avatar_url),
      tutor:tutors!conversations_tutor_id_fkey(id, name, headline, avatar_url, user_id)
    `
    )
    .single();

  if (insertError) throw insertError;
  return created as Conversation;
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('messages')
    .select(
      `
      *,
      sender:profiles!messages_sender_id_fkey(id, full_name, role, avatar_url)
    `
    )
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function sendMessage(params: {
  conversation: Conversation;
  senderId: string;
  senderRole: UserRole;
  body: string;
}): Promise<Message> {
  const sb = requireSupabase();
  const trimmed = params.body.trim();
  if (!trimmed) {
    throw new Error('Message cannot be empty.');
  }

  const { data: msg, error: msgError } = await sb
    .from('messages')
    .insert({
      conversation_id: params.conversation.id,
      sender_id: params.senderId,
      sender_role: params.senderRole,
      body: trimmed,
      is_read: false,
    })
    .select(
      `
      *,
      sender:profiles!messages_sender_id_fkey(id, full_name, role, avatar_url)
    `
    )
    .single();

  if (msgError) throw msgError;

  const isStudentSender = params.senderId === params.conversation.student_id;
  const nextStudentUnread = isStudentSender
    ? 0
    : (params.conversation.student_unread_count || 0) + 1;
  const nextTutorUnread = isStudentSender
    ? (params.conversation.tutor_unread_count || 0) + 1
    : 0;

  const { error: convError } = await sb
    .from('conversations')
    .update({
      last_message: trimmed,
      last_message_at: msg.created_at,
      student_unread_count: nextStudentUnread,
      tutor_unread_count: nextTutorUnread,
    })
    .eq('id', params.conversation.id);

  if (convError) throw convError;
  return msg as Message;
}

export async function markConversationRead(
  conversation: Conversation,
  viewer: Profile
): Promise<void> {
  const sb = requireSupabase();
  const isStudentViewer = viewer.id === conversation.student_id;

  const updatePayload = isStudentViewer
    ? { student_unread_count: 0 }
    : { tutor_unread_count: 0 };

  const { error: convErr } = await sb
    .from('conversations')
    .update(updatePayload)
    .eq('id', conversation.id);

  if (convErr) throw convErr;

  const { error: msgErr } = await sb
    .from('messages')
    .update({ is_read: true })
    .eq('conversation_id', conversation.id)
    .neq('sender_id', viewer.id)
    .eq('is_read', false);

  if (msgErr) throw msgErr;
}

export async function fetchReviewsForTutor(tutorId: string): Promise<Review[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('reviews')
    .select(
      `
      *,
      student:profiles!reviews_student_id_fkey(id, full_name, grade_level, avatar_url)
    `
    )
    .eq('tutor_id', tutorId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Review[];
}

export async function submitReview(params: {
  tutorId: string;
  studentId: string;
  rating: number;
  comment: string;
}): Promise<{ review: Review; tutor: Tutor | null }> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('reviews')
    .upsert(
      {
        tutor_id: params.tutorId,
        student_id: params.studentId,
        rating: params.rating,
        comment: params.comment.trim(),
      },
      { onConflict: 'tutor_id,student_id' }
    )
    .select(
      `
      *,
      student:profiles!reviews_student_id_fkey(id, full_name, grade_level, avatar_url)
    `
    )
    .single();

  if (error) throw error;

  const refreshedTutor = await fetchTutorById(params.tutorId);
  return { review: data as Review, tutor: refreshedTutor };
}

export async function deleteReview(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('reviews').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchAdminStats(): Promise<{
  totalTutors: number;
  totalStudents: number;
  pendingRequests: number;
  activeChats: number;
}> {
  const sb = requireSupabase();
  const [tutorsRes, studentsRes, pendingRes, chatsRes] = await Promise.all([
    sb.from('tutors').select('*', { count: 'exact', head: true }),
    sb.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
    sb
      .from('demo_requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Pending'),
    sb.from('conversations').select('*', { count: 'exact', head: true }),
  ]);

  if (tutorsRes.error) throw tutorsRes.error;
  if (studentsRes.error) throw studentsRes.error;
  if (pendingRes.error) throw pendingRes.error;
  if (chatsRes.error) throw chatsRes.error;

  return {
    totalTutors: tutorsRes.count ?? 0,
    totalStudents: studentsRes.count ?? 0,
    pendingRequests: pendingRes.count ?? 0,
    activeChats: chatsRes.count ?? 0,
  };
}
