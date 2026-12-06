import type {
  Announcement,
  AnnouncementListResponse,
  AnnouncementQuestionResponse,
  AuthTokenResponse,
  ChatAssistResponse,
  ChatHistoryResponse,
  ChatMessage,
  ChatSummaryResponse,
  Community,
  DashboardStatistics,
  HealthStatus,
  MembershipRequestItem,
  MyCommunityItem,
  PDFPreviewResponse,
  UpcomingDeadlineItem,
  User,
} from "@/types/announcement";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("noir_token") : null;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const payload = await response.json();
      if (typeof payload?.detail === "string") {
        detail = payload.detail;
      } else if (Array.isArray(payload?.detail)) {
        detail = payload.detail.map((item: { msg?: string }) => item.msg || "").join(", ");
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  getHealth: () => request<HealthStatus>("/health"),

  previewPdf: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return request<PDFPreviewResponse>("/api/v1/announcements/preview-pdf", {
      method: "POST",
      body: formData,
    });
  },

  uploadPdf: (
    file: File,
    autoSummarize = true,
    isPublished = true,
    communityId?: string,
    noticeScope = "university",
    targetDepartment?: string
  ) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("auto_summarize", String(autoSummarize));
    formData.append("is_published", String(isPublished));
    formData.append("notice_scope", noticeScope);
    if (targetDepartment) formData.append("target_department", targetDepartment);
    if (communityId) formData.append("community_id", communityId);
    return request<Announcement>("/api/v1/announcements/upload", {
      method: "POST",
      body: formData,
    });
  },

  submitText: (payload: {
    title?: string;
    text: string;
    auto_summarize?: boolean;
    is_published?: boolean;
    notice_scope?: string;
    target_department?: string;
    community_id?: string;
  }) =>
    request<Announcement>("/api/v1/announcements/text", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  summarizeAnnouncement: (id: string) =>
    request<Announcement>(`/api/v1/announcements/${id}/summarize`, {
      method: "POST",
    }),

  askQuestion: (id: string, question: string) =>
    request<AnnouncementQuestionResponse>(`/api/v1/announcements/${id}/ask`, {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  listAnnouncements: (params?: {
    page?: number;
    page_size?: number;
    category?: string;
    priority?: string;
    date_from?: string;
    date_to?: string;
    q?: string;
    include_drafts?: boolean;
    community_id?: string;
    scope?: string;
  }) => {
    const search = new URLSearchParams();
    if (params?.page) search.set("page", String(params.page));
    if (params?.page_size) search.set("page_size", String(params.page_size));
    if (params?.category) search.set("category", params.category);
    if (params?.priority) search.set("priority", params.priority);
    if (params?.date_from) search.set("date_from", params.date_from);
    if (params?.date_to) search.set("date_to", params.date_to);
    if (params?.q) search.set("q", params.q);
    if (params?.include_drafts) search.set("include_drafts", "true");
    if (params?.community_id) search.set("community_id", params.community_id);
    if (params?.scope) search.set("scope", params.scope);
    const qs = search.toString();
    const endpoint = params?.q ? "/api/v1/announcements/search" : "/api/v1/announcements";
    return request<AnnouncementListResponse>(`${endpoint}${qs ? `?${qs}` : ""}`);
  },

  getAnnouncement: (id: string) => request<Announcement>(`/api/v1/announcements/${id}`),

  updateAnnouncementAdmin: (
    id: string,
    payload: {
      category?: string;
      priority?: string;
      priority_reason?: string;
      is_published?: boolean;
      notice_scope?: string;
    }
  ) =>
    request<Announcement>(`/api/v1/announcements/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteAnnouncement: (id: string) =>
    request<void>(`/api/v1/announcements/${id}`, {
      method: "DELETE",
    }),

  getDashboardStats: () => request<DashboardStatistics>("/api/v1/dashboard/statistics"),
  getRecentAnnouncements: (limit = 5) =>
    request<Announcement[]>(`/api/v1/dashboard/recent?limit=${limit}`),
  getUpcomingDeadlines: (limit = 8) =>
    request<UpcomingDeadlineItem[]>(`/api/v1/dashboard/upcoming-deadlines?limit=${limit}`),

  auth: {
    register: (payload: {
      name: string;
      email: string;
      password: string;
      role: "student" | "community_admin";
      srn?: string;
      class_section?: string;
      semester?: string;
      department?: string;
      outlook_email?: string;
      phone?: string;
    }) =>
      request<AuthTokenResponse>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      request<AuthTokenResponse>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    me: () => request<User>("/api/v1/auth/me"),
    updateRole: (role: "student" | "community_admin") =>
      request<AuthTokenResponse>("/api/v1/auth/me/role", {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),
    updateProfile: (payload: {
      name?: string;
      role?: "student" | "community_admin";
      srn?: string;
      class_section?: string;
      semester?: string;
      department?: string;
      outlook_email?: string;
      phone?: string;
    }) =>
      request<AuthTokenResponse>("/api/v1/auth/me/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    googleStatus: () => request<{ configured: boolean }>("/api/v1/auth/google/status"),
    googleLoginUrl: () => `${API_BASE_URL}/api/v1/auth/google/login`,
  },

  calendar: {
    feedUrl: (token?: string | null) =>
      `${API_BASE_URL}/api/v1/calendar/feed.ics${
        token ? `?token=${encodeURIComponent(token)}` : ""
      }`,
    syncGoogle: (announcementId?: string) =>
      request<{ synced: number; message: string }>("/api/v1/calendar/google/sync", {
        method: "POST",
        body: JSON.stringify(announcementId ? { announcement_id: announcementId } : {}),
      }),
  },

  communities: {
    create: (payload: {
      name: string;
      description?: string;
      category: "Club" | "Project Team" | "Department" | "Other";
    }) =>
      request<Community>("/api/v1/communities", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    my: () => request<MyCommunityItem[]>("/api/v1/communities/my"),
    join: (invite_code: string) =>
      request<MyCommunityItem>("/api/v1/communities/join", {
        method: "POST",
        body: JSON.stringify({ invite_code }),
      }),
    get: (id: string) => request<MyCommunityItem>(`/api/v1/communities/${id}`),
    requests: (id: string) =>
      request<MembershipRequestItem[]>(`/api/v1/communities/${id}/requests`),
    decideRequest: (id: string, membershipId: string, action: "approve" | "reject") =>
      request<MembershipRequestItem>(`/api/v1/communities/${id}/requests/${membershipId}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      }),
    regenerateCode: (id: string) =>
      request<Community>(`/api/v1/communities/${id}/regenerate-code`, {
        method: "POST",
      }),
  },

  chat: {
    wsUrl: (communityId: string, token: string) => {
      const wsBase = API_BASE_URL.replace(/^http/, "ws");
      return `${wsBase}/ws/communities/${communityId}?token=${encodeURIComponent(token)}`;
    },
    messages: (communityId: string) =>
      request<ChatHistoryResponse>(`/api/v1/communities/${communityId}/chat/messages`),
    sendMessage: (communityId: string, content: string) =>
      request<ChatMessage>(`/api/v1/communities/${communityId}/chat/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      }),
    markRead: (communityId: string) =>
      request<{ last_read_at: string }>(`/api/v1/communities/${communityId}/chat/read`, {
        method: "POST",
      }),
    summarize: (communityId: string, scope: "unread" | "last_24h" | "last_50") =>
      request<ChatSummaryResponse>(`/api/v1/communities/${communityId}/chat/summarize`, {
        method: "POST",
        body: JSON.stringify({ scope }),
      }),
    assist: (
      communityId: string,
      draft: string,
      mode: "fix_grammar" | "make_formal" | "make_concise"
    ) =>
      request<{ improved_text: string; ai_model: string }>(`/api/v1/communities/${communityId}/chat/assist`, {
        method: "POST",
        body: JSON.stringify({ draft, mode }),
      }),
  },

  admin: {
    students: (params?: { department?: string; q?: string }) => {
      const search = new URLSearchParams();
      if (params?.department) search.set("department", params.department);
      if (params?.q) search.set("q", params.q);
      const qs = search.toString();
      return request<User[]>(`/api/v1/admin/students${qs ? `?${qs}` : ""}`);
    },
  },

  superadmin: {
    listAdmins: () => request<User[]>("/api/v1/superadmin/admins"),
    createAdmin: (payload: {
      name: string;
      email: string;
      password: string;
      role: "dept_admin" | "general_admin";
      department?: string;
    }) =>
      request<User>("/api/v1/superadmin/admins", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    deleteAdmin: (userId: string) =>
      request<void>(`/api/v1/superadmin/admins/${userId}`, {
        method: "DELETE",
      }),
    listAllUsers: (params?: { role?: string; department?: string; q?: string }) => {
      const search = new URLSearchParams();
      if (params?.role) search.set("role", params.role);
      if (params?.department) search.set("department", params.department);
      if (params?.q) search.set("q", params.q);
      const qs = search.toString();
      return request<User[]>(`/api/v1/superadmin/users${qs ? `?${qs}` : ""}`);
    },
    deleteUser: (userId: string) =>
      request<void>(`/api/v1/superadmin/users/${userId}`, {
        method: "DELETE",
      }),
  },
};
