// User types
export interface User {
  id: number
  email: string
  username?: string
  full_name?: string
  avatar_url?: string
  role: "guest" | "user" | "premium" | "admin"
  auth_provider: "email" | "google" | "github"
  is_active: boolean
  is_verified: boolean
  language: string
  skill_level: "beginner" | "intermediate" | "advanced"
  created_at: string
  last_login?: string
}

export interface AuthTokens {
  access_token: string
  token_type: string
  user: User
}

// Review types
export type IssueType = 
  | "syntax" 
  | "logical" 
  | "performance" 
  | "security" 
  | "style" 
  | "best_practice" 
  | "complexity"

export type IssueSeverity = "info" | "low" | "medium" | "high" | "critical"

export interface ReviewIssue {
  id: number
  type: IssueType
  severity: IssueSeverity
  line_start?: number
  line_end?: number
  column_start?: number
  column_end?: number
  title: string
  explanation: string
  suggestion: string
  code_snippet?: string
  fixed_code_snippet?: string
  benefit?: string
  potential_drawback?: string
  rule_id?: string
  source?: "static" | "ai"
}

export interface Complexity {
  time_complexity?: string
  space_complexity?: string
  confidence?: "high" | "medium" | "low"
  details?: Record<string, any>
  best_case?: string
  average_case?: string
  worst_case?: string
  limitations?: string[]
}

export interface OptimizedCode {
  optimized_code: string
  explanation?: string
  improvements?: Array<{
    type: string
    description: string
    before: string
    after: string
  }>
}

export type ReviewStatus = "pending" | "processing" | "completed" | "failed"

export interface CodeReview {
  id: number
  language: string
  status: ReviewStatus
  summary?: string
  score?: number
  issues: ReviewIssue[]
  complexity?: Complexity
  optimized_code?: OptimizedCode
  ai_provider?: string
  ai_model?: string
  tokens_used?: number
  created_at: string
  completed_at?: string
  filename?: string
}

export interface ReviewListItem {
  id: number
  language: string
  filename?: string
  status: ReviewStatus
  summary?: string
  score?: number
  created_at: string
  completed_at?: string
}

// Project types
export interface ProjectFile {
  id: number
  project_id: number
  filename: string
  path?: string
  content: string
  language: string
  size: number
  created_at: string
  updated_at: string
}

export interface CodeProject {
  id: number
  user_id: number
  name: string
  description?: string
  language: string
  is_public: boolean
  created_at: string
  updated_at: string
  files: ProjectFile[]
  recent_reviews: ReviewListItem[]
}

export interface ProjectListItem {
  id: number
  name: string
  description?: string
  language: string
  is_public: boolean
  file_count: number
  review_count: number
  created_at: string
  updated_at: string
}

// Chat types
export type ChatRole = "user" | "assistant" | "system"

export interface ChatMessage {
  id: number
  role: ChatRole
  content: string
  metadata?: Record<string, any>
  tokens_used?: number
  model_used?: string
  created_at: string
}

export interface ChatSession {
  id: number
  title?: string
  language: "uz" | "en"
  skill_level: "beginner" | "intermediate" | "advanced"
  review_id?: number
  created_at: string
  updated_at: string
  message_count: number
}

// API types
export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface LanguageInfo {
  id: string
  name: string
  extensions: string[]
  mime_types: string[]
}

// Request types
export interface CodeReviewRequest {
  code: string
  language: "python" | "javascript" | "typescript"
  filename?: string
  project_id?: number
  skill_level: "beginner" | "intermediate" | "advanced"
}

export interface ExplainCodeRequest {
  code: string
  language: "python" | "javascript" | "typescript"
  skill_level: "beginner" | "intermediate" | "advanced"
  focus?: string
}

export interface OptimizeCodeRequest {
  code: string
  language: "python" | "javascript" | "typescript"
  focus?: string
}

export interface ComplexityAnalysisRequest {
  code: string
  language: "python" | "javascript" | "typescript"
}

export interface ChatRequest {
  message: string
  session_id?: number
  review_id?: number
  language: "uz" | "en"
  skill_level: "beginner" | "intermediate" | "advanced"
  context?: Record<string, any>
}

export interface ChatResponse {
  message: ChatMessage
  session: ChatSession
  suggested_questions?: string[]
  exercises?: Array<{
    title: string
    description: string
    difficulty: "easy" | "medium" | "hard"
    starter_code: string
    solution: string
    hints: string[]
  }>
}