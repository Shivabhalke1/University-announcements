export type PriorityLevel = "HIGH" | "MEDIUM" | "LOW";

export type NoticeScope = "university" | "department" | "class_section" | "placements";

export type AnnouncementCategory =
  | "Examination"
  | "Events"
  | "Holidays"
  | "Placements"
  | "Fees and Payments"
  | "Registration"
  | "Workshops"
  | "Academic Notices"
  | "General Announcements"
  | "Other";

export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  "Examination",
  "Events",
  "Holidays",
  "Placements",
  "Fees and Payments",
  "Registration",
  "Workshops",
  "Academic Notices",
  "General Announcements",
  "Other",
];

export interface ExtractedDateItem {
  label: string;
  date_text: string;
  iso_date: string | null;
  date_type:
    | "start_date"
    | "end_date"
    | "registration_deadline"
    | "examination_date"
    | "event_date"
    | "circular_date"
    | "other";
}

export interface AISummary {
  id: string;
  announcement_id: string;
  organization: string | null;
  event_name: string | null;
  target_audience: string[];
  short_summary: string;
  detailed_summary: string;
  main_purpose: string;
  student_friendly_explanation: string | null;
  important_points: string[];
  extracted_dates: ExtractedDateItem[];
  venue: string | null;
  timings: string | null;
  instructions: string[];
  required_actions: string[];
  contact_information: string[];
  missing_information: string[];
  ai_model: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  original_text: string;
  original_filename: string | null;
  file_url: string | null;
  category: AnnouncementCategory | string;
  priority: PriorityLevel;
  priority_reason: string | null;
  source_type: "pdf" | "text";
  processing_status: "pending" | "processing" | "completed" | "failed";
  is_published: boolean;
  notice_scope: NoticeScope | string;
  target_department?: string | null;
  community_id: string | null;
  created_at: string;
  updated_at: string;
  ai_summary: AISummary | null;
}

export interface AnnouncementListResponse {
  items: Announcement[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStatistics {
  total_announcements: number;
  high_priority_count: number;
  medium_priority_count: number;
  low_priority_count: number;
  completed_count: number;
  upcoming_deadlines_count: number;
  categories: { category: string; count: number }[];
  priorities: { priority: string; count: number }[];
}

export interface UpcomingDeadlineItem {
  announcement_id: string;
  announcement_title: string;
  category: string;
  priority: PriorityLevel;
  label: string;
  date_text: string;
  iso_date: string | null;
  date_type: string;
}

export interface PDFPreviewResponse {
  filename: string;
  char_count: number;
  page_count: number;
  extracted_text: string;
}

export interface AnnouncementQuestionResponse {
  answer: string;
  grounded: boolean;
  ai_model: string;
}

export const DEPARTMENT_OPTIONS = [
  "CSE_AIML",
  "CSE_AIDS",
  "CSE",
  "ECE",
  "EEE",
  "ME",
  "CIVIL",
  "Other",
] as const;

export interface User {
  id: string;
  name: string;
  email: string;
  role:
    | "student"
    | "community_admin"
    | "college_admin"
    | "dept_admin"
    | "general_admin"
    | "superadmin";
  department?: string | null;
  job_title?: string | null;
  srn?: string | null;
  class_section?: string | null;
  semester?: string | null;
  outlook_email?: string | null;
  phone?: string | null;
  profile_completed?: boolean;
  microsoft_id?: string | null;
  google_id?: string | null;
  created_at: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Community {
  id: string;
  name: string;
  description: string | null;
  category: "Club" | "Project Team" | "Department" | "Other";
  invite_code: string;
  created_by: string;
  is_active: boolean;
  created_at: string;
}

export interface MyCommunityItem {
  community: Community;
  member_role: "admin" | "member";
  status: "pending" | "approved" | "rejected";
  requested_at: string;
  approved_at: string | null;
}

export interface MembershipRequestItem {
  id: string;
  community_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  member_role: string;
  status: "pending" | "approved" | "rejected";
  requested_at: string;
  approved_at: string | null;
}

export interface ChatMessage {
  id: string;
  community_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  content: string;
  created_at: string;
}

export interface ChatHistoryResponse {
  messages: ChatMessage[];
  unread_count: number;
  last_read_at: string | null;
}

export interface ChatSummaryResponse {
  tldr: string;
  decisions: string[];
  action_items: string[];
  open_questions: string[];
  message_count: number;
  ai_model: string;
}

export interface ChatAssistResponse {
  improved_text: string;
  ai_model: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  environment: string;
  database: string;
  database_error: string | null;
  llm_provider: string;
  llm_configured: boolean;
}
