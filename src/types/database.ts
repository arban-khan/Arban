export type UserRole = 'student' | 'tutor' | 'admin';

export type TuitionMode = 'Tuition Center' | 'Online' | 'Home Tuition';

export type DemoStatus = 'Pending' | 'Approved' | 'Scheduled' | 'Completed' | 'Declined';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  grade_level: string | null;
  phone: string | null;
  bio: string | null;
  created_at: string;
}

export interface Tutor {
  id: string;
  user_id: string | null;
  name: string;
  headline: string;
  avatar_url: string | null;
  subjects: string[];
  grade_levels: string[];
  modes: TuitionMode[];
  fee_amount: number;
  fee_unit: 'month' | 'hour';
  timings: string;
  location: string | null;
  experience_years: number;
  bio: string;
  is_verified: boolean;
  is_featured: boolean;
  rating_avg: number;
  reviews_count: number;
  created_at: string;
}

export interface DemoRequest {
  id: string;
  student_id: string;
  tutor_id: string;
  subject: string;
  mode: TuitionMode;
  preferred_time: string;
  note: string | null;
  status: DemoStatus;
  created_at: string;
  updated_at: string;
  student?: Pick<Profile, 'id' | 'full_name' | 'email' | 'grade_level' | 'avatar_url'>;
  tutor?: Pick<Tutor, 'id' | 'name' | 'headline' | 'avatar_url' | 'subjects' | 'user_id'>;
}

export interface Conversation {
  id: string;
  student_id: string;
  tutor_id: string;
  tutor_user_id: string | null;
  last_message: string | null;
  last_message_at: string;
  student_unread_count: number;
  tutor_unread_count: number;
  created_at: string;
  student?: Pick<Profile, 'id' | 'full_name' | 'email' | 'role' | 'avatar_url'>;
  tutor?: Pick<Tutor, 'id' | 'name' | 'headline' | 'avatar_url' | 'user_id'>;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_role: UserRole;
  body: string;
  is_read: boolean;
  created_at: string;
  sender?: Pick<Profile, 'id' | 'full_name' | 'role' | 'avatar_url'>;
}

export interface Review {
  id: string;
  tutor_id: string;
  student_id: string;
  rating: number;
  comment: string;
  created_at: string;
  student?: Pick<Profile, 'id' | 'full_name' | 'grade_level' | 'avatar_url'>;
}

export type AppTab = 'home' | 'tutors' | 'inbox' | 'requests' | 'account';
