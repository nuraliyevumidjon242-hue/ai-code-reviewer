import axios, { AxiosError, InternalAxiosRequestConfig } from "axios"
import { getSession, signOut } from "next-auth/react"
import { ChatMessage, ChatResponse, ChatSession, PaginatedResponse } from "@/types"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
})

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const session = await getSession()
    if (session?.accessToken) {
      config.headers.Authorization = `Bearer ${session.accessToken}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      await signOut({ callbackUrl: "/login" })
    }
    return Promise.reject(error)
  }
)

// Auth endpoints
export const authApi = {
  register: (data: { email: string; password: string; username?: string; full_name?: string }) =>
    api.post("/auth/register", data),
  
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  
  getMe: () => api.get("/auth/me"),
  
  updateMe: (data: Partial<{ username: string; full_name: string; avatar_url: string; language: string; skill_level: string }>) =>
    api.patch("/auth/me", data),
  
  changePassword: (data: { current_password: string; new_password: string }) =>
    api.post("/auth/change-password", data),
  
  googleAuth: () => api.get("/auth/google"),
  
  githubAuth: () => api.get("/auth/github"),
  
  oauthCallback: (provider: "google" | "github", code: string) =>
    api.post(`/auth/callback/${provider}`, { code }),
  
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
  
  resetPassword: (token: string, new_password: string) => api.post("/auth/reset-password", { token, new_password }),
  
  logout: () => api.post("/auth/logout"),
}

// Review endpoints
export const reviewApi = {
  analyze: (data: {
    code: string
    language: "python" | "javascript" | "typescript"
    filename?: string
    project_id?: number
    skill_level: "beginner" | "intermediate" | "advanced"
  }) => api.post("/review/analyze", data),
  
  get: (id: number) => api.get(`/review/${id}`),
  
  list: (params?: { page?: number; page_size?: number; status?: string }) =>
    api.get("/review/", { params }),
  
  delete: (id: number) => api.delete(`/review/${id}`),
  
  stats: () => api.get("/review/stats/summary"),
  
  explain: (data: {
    code: string
    language: "python" | "javascript" | "typescript"
    skill_level: "beginner" | "intermediate" | "advanced"
    focus?: string
  }) => api.post("/review/explain", data),
  
  optimize: (data: {
    code: string
    language: "python" | "javascript" | "typescript"
    focus?: string
  }) => api.post("/review/optimize", data),
  
  complexity: (data: {
    code: string
    language: "python" | "javascript" | "typescript"
  }) => api.post("/review/complexity", data),
}

// Project endpoints
export const projectApi = {
  create: (data: {
    name: string
    description?: string
    language: "python" | "javascript" | "typescript"
    is_public?: boolean
    files?: Array<{ filename: string; path?: string; content: string; language: string }>
  }) => api.post("/projects/", data),
  
  list: (params?: { page?: number; page_size?: number }) =>
    api.get("/projects/", { params }),
  
  get: (id: number) => api.get(`/projects/${id}`),
  
  update: (id: number, data: Partial<{
    name: string
    description: string
    language: "python" | "javascript" | "typescript"
    is_public: boolean
  }>) => api.patch(`/projects/${id}`, data),
  
  delete: (id: number) => api.delete(`/projects/${id}`),
  
  addFile: (projectId: number, data: { filename: string; content: string; language: string; path?: string }) =>
    api.post(`/projects/${projectId}/files`, data),
  
  updateFile: (projectId: number, fileId: number, data: Partial<{ filename: string; content: string; path: string }>) =>
    api.patch(`/projects/${projectId}/files/${fileId}`, data),
  
  deleteFile: (projectId: number, fileId: number) =>
    api.delete(`/projects/${projectId}/files/${fileId}`),
}

// Chat endpoints
export const chatApi = {
  createSession: (data: {
    title?: string
    review_id?: number
    language?: "uz" | "en"
    skill_level?: "beginner" | "intermediate" | "advanced"
    context?: Record<string, any>
  }) => api.post<ChatSession>("/chat/sessions", data),
  
  listSessions: (params?: { page?: number; page_size?: number }) =>
    api.get<PaginatedResponse<ChatSession>>("/chat/sessions", { params }),
  
  getSession: (id: number) => api.get<ChatSession>(`/chat/sessions/${id}`),
  
  updateSession: (id: number, data: Partial<{ title: string; language: "uz" | "en"; skill_level: "beginner" | "intermediate" | "advanced" }>) =>
    api.patch(`/chat/sessions/${id}`, data),
  
  deleteSession: (id: number) => api.delete(`/chat/sessions/${id}`),
  
  getMessages: (sessionId: number, limit?: number) =>
    api.get<ChatMessage[]>(`/chat/sessions/${sessionId}/messages`, { params: { limit } }),
  
  sendMessage: (data: {
    message: string
    session_id?: number
    review_id?: number
    language: "uz" | "en"
    skill_level: "beginner" | "intermediate" | "advanced"
    context?: Record<string, any>
  }) => api.post<ChatResponse>("/chat/message", data),
}

// Language endpoints
export const languageApi = {
  list: () => api.get("/languages/"),
  get: (id: string) => api.get(`/languages/${id}`),
}

// Health endpoints
export const healthApi = {
  check: () => api.get("/health/"),
  ready: () => api.get("/health/ready"),
  live: () => api.get("/health/live"),
}