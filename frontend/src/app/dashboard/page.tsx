"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { api, reviewApi, projectApi, chatApi } from "@/lib/api"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { 
  Code, 
  FolderOpen, 
  MessageSquare, 
  BarChart, 
  Settings, 
  ArrowRight,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Loader2,
  Plus,
  ExternalLink,
} from "lucide-react"
import { ReviewListItem, ProjectListItem, ChatSession } from "@/types"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"

export default function DashboardPage() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    total_reviews: 0,
    average_score: 0,
    completed_reviews: 0,
    failed_reviews: 0,
  })
  const [recentReviews, setRecentReviews] = useState<ReviewListItem[]>([])
  const [projects, setProjects] = useState<ProjectListItem[]>([])
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      fetchDashboardData()
    }
  }, [user])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, reviewsRes, projectsRes, chatsRes] = await Promise.all([
        reviewApi.stats(),
        reviewApi.list({ page_size: 5 }),
        projectApi.list({ page_size: 4 }),
        chatApi.listSessions({ page_size: 4 }),
      ])
      
      setStats(statsRes.data)
      setRecentReviews(reviewsRes.data.items)
      setProjects(projectsRes.data.items)
      setChatSessions(chatsRes.data.items)
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary">
                <Code className="h-6 w-6" />
                <span>AI Code Reviewer</span>
              </Link>
              <nav className="hidden md:flex items-center gap-4 text-sm">
                <Link href="/review" className="text-muted-foreground hover:text-foreground">Tahlil</Link>
                <Link href="/dashboard" className="font-medium text-primary">Dashboard</Link>
                <Link href="/projects" className="text-muted-foreground hover:text-foreground">Loyihalar</Link>
                <Link href="/history" className="text-muted-foreground hover:text-foreground">Tarix</Link>
                <Link href="/tutor" className="text-muted-foreground hover:text-foreground">AI O'qituvchi</Link>
              </nav>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-3 text-sm text-muted-foreground">
                <span>{user.username || user.email.split("@")[0]}</span>
                <Badge variant="secondary">{user.role}</Badge>
              </div>
              <Link href="/review">
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Yangi Tahlil
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Salom, {user.full_name || user.username || user.email.split("@")[0]}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Kod tahlil statistikangiz va so'nggi faollikingiz
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Jami Tahlillar"
            value={stats.total_reviews}
            icon={Code}
            color="text-blue-500"
            bgColor="bg-blue-500/10"
          />
          <StatCard
            title="O'rtacha Ball"
            value={`${stats.average_score}/100`}
            icon={BarChart}
            color="text-green-500"
            bgColor="bg-green-500/10"
          />
          <StatCard
            title="Muvaffaqiyatli"
            value={stats.completed_reviews}
            icon={CheckCircle}
            color="text-emerald-500"
            bgColor="bg-emerald-500/10"
          />
          <StatCard
            title="Xatoliklar"
            value={stats.failed_reviews}
            icon={AlertTriangle}
            color="text-red-500"
            bgColor="bg-red-500/10"
          />
        </div>

        {/* Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Recent Reviews */}
          <div className="lg:col-span-2 space-y-6">
            <SectionHeader 
              title="So'nggi Tahlillar" 
              action={<Link href="/history"><Button variant="ghost" size="sm">Barchasi <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>} 
            />
            
            {recentReviews.length === 0 ? (
              <EmptyState
                icon={Code}
                title="Hozircha tahlillar yo'q"
                description="Birinchi kod tahlilingizni amalga oshiring"
                action={<Link href="/review"><Button>Kod Tahlil Qilish</Button></Link>}
              />
            ) : (
              <div className="space-y-3">
                {recentReviews.map((review) => (
                  <ReviewRow key={review.id} review={review} />
                ))}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Projects */}
            <SectionHeader 
              title="Loyihalarim" 
              action={<Link href="/projects"><Button variant="ghost" size="sm">Barchasi <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>} 
            />
            
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="Loyihalar yo'q"
                description="Yangi loyiha yarating va fayllarni saqlang"
                action={<Link href="/projects"><Button size="sm">Loyiha Yaratish</Button></Link>}
                compact
              />
            ) : (
              <div className="space-y-2">
                {projects.map((project) => (
                  <ProjectRow key={project.id} project={project} />
                ))}
              </div>
            )}

            {/* Chat Sessions */}
            <SectionHeader 
              title="AI O'qituvchi Sessiyalari" 
              action={<Link href="/tutor"><Button variant="ghost" size="sm">Barchasi <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>} 
            />
            
            {chatSessions.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="Suhbatlar yo'q"
                description="AI o'qituvchi bilan suhbat boshlang"
                action={<Link href="/tutor"><Button size="sm">O'qituvchini Ochish</Button></Link>}
                compact
              />
            ) : (
              <div className="space-y-2">
                {chatSessions.map((session) => (
                  <ChatSessionRow key={session.id} session={session} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

// Components
function getStatusBadge(status: string) {
  switch (status) {
    case "completed":
      return <Badge variant="success"><CheckCircle className="h-3 w-3 mr-1" /> Yakunlandi</Badge>
    case "processing":
      return <Badge variant="warning"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Jarayonda</Badge>
    case "failed":
      return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Xato</Badge>
    default:
      return <Badge variant="default"><Clock className="h-3 w-3 mr-1" /> Kutilmoqda</Badge>
  }
}

function StatCard({ title, value, icon: Icon, color, bgColor }: { 
  title: string
  value: string | number
  icon: React.ComponentType<{ className?: string }>
  color: string
  bgColor: string
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
          </div>
          <div className={`${bgColor} ${color} p-3 rounded-xl`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function SectionHeader({ title, action }: { title: string; action: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {action}
    </div>
  )
}

function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  action, 
  compact 
}: { 
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  action: React.ReactNode
  compact?: boolean
}) {
  return (
    <Card>
      <CardContent className={`p-6 text-center ${compact ? "py-4" : ""}`}>
        <div className={`mx-auto mb-3 text-muted-foreground/50 ${compact ? "w-10 h-10" : "w-12 h-12"}`}>
          <Icon className={`${compact ? "h-5 w-5" : "h-6 w-6"}`} />
        </div>
        {!compact && <h3 className="font-medium text-foreground mb-1">{title}</h3>}
        <p className="text-sm text-muted-foreground mb-3">{description}</p>
        <div className="flex justify-center">{action}</div>
      </CardContent>
    </Card>
  )
}

function ReviewRow({ review }: { review: ReviewListItem }) {
  return (
    <Link href={`/review/${review.id}`} className="block">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Code className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-foreground">{review.filename || "Kod tahlili"}</p>
                <p className="text-sm text-muted-foreground">
                  {review.language} • {formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {review.score !== null && (
                <span className="text-sm font-medium">
                  {review.score}/100
                </span>
              )}
              {getStatusBadge(review.status)}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

function ProjectRow({ project }: { project: ProjectListItem }) {
  return (
    <Link href={`/projects/${project.id}`} className="block">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <FolderOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-foreground">{project.name}</p>
                <p className="text-sm text-muted-foreground">
                  {project.language} • {project.file_count} fayl
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground hover:text-foreground" />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

function ChatSessionRow({ session }: { session: ChatSession }) {
  return (
    <Link href={`/tutor?session=${session.id}`} className="block">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 text-green-500 flex items-center justify-center">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">{session.title || "Yangi suhbat"}</p>
                <p className="text-sm text-muted-foreground">
                  {session.message_count} xabar • {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground hover:text-foreground" />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}