"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { api, projectApi } from "@/lib/api"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { Badge } from "@/components/ui/Badge"
import { 
  FolderOpen, 
  Plus, 
  Search, 
  MoreVertical, 
  Edit, 
  Trash2, 
  ExternalLink,
  Loader2,
  FileText,
  Clock,
} from "lucide-react"
import { ProjectListItem } from "@/types"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import toast from "react-hot-toast"

const languageOptions = [
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
]

export default function ProjectsPage() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [projects, setProjects] = useState<ProjectListItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    language: "python" as "python" | "javascript" | "typescript",
    is_public: false,
  })

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      fetchProjects()
    }
  }, [user, page])

  const fetchProjects = async () => {
    try {
      const res = await projectApi.list({ page, page_size: 12 })
      setProjects(res.data.items)
      setTotalPages(res.data.total_pages)
    } catch (error) {
      toast.error("Loyihalarni yuklashda xatolik")
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      toast.error("Loyiha nomi majburiy")
      return
    }
    
    setCreating(true)
    try {
      await projectApi.create({
        name: formData.name,
        description: formData.description || undefined,
        language: formData.language,
        is_public: formData.is_public,
      })
      toast.success("Loyiha yaratildi")
      setShowCreateModal(false)
      setFormData({ name: "", description: "", language: "python", is_public: false })
      fetchProjects()
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Loyiha yaratishda xatolik")
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Ushbu loyihani o'chirishga ishonchingiz komilmi?")) return
    
    try {
      await projectApi.delete(id)
      toast.success("Loyiha o'chirildi")
      fetchProjects()
    } catch (error) {
      toast.error("O'chirishda xatolik")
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
                <FolderOpen className="h-6 w-6" />
                <span>Loyihalarim</span>
              </Link>
              <nav className="hidden md:flex items-center gap-4 text-sm">
                <Link href="/review" className="text-muted-foreground hover:text-foreground">Tahlil</Link>
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">Dashboard</Link>
                <Link href="/projects" className="font-medium text-primary">Loyihalar</Link>
                <Link href="/history" className="text-muted-foreground hover:text-foreground">Tarix</Link>
                <Link href="/tutor" className="text-muted-foreground hover:text-foreground">AI O'qituvchi</Link>
              </nav>
            </div>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Yangi Loyiha
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Loyihalarni qidirish..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 h-10 rounded-lg border border-input bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="Hozircha lohiyalar yo'q"
            description="Birinchi lohiyangizni yarating va kod fayllarini saqlang"
            action={<Button onClick={() => setShowCreateModal(true)}>Loyiha Yaratish</Button>}
          />
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} onDelete={handleDelete} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.max(1, p - 1))} 
                  disabled={page === 1}
                >
                  Oldingi
                </Button>
                <span className="text-sm text-muted-foreground">
                  Sahifa {page} / {totalPages}
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                  disabled={page === totalPages}
                >
                  Keyingi
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Create Modal */}
      {showCreateModal && (
        <Modal onClose={() => setShowCreateModal(false)} isOpen>
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Yangi Loyiha Yaratish</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <Input
                label="Loyiha nomi"
                placeholder="Mening loyiham"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <Input
                label="Tavsif (ixtiyoriy)"
                placeholder="Loyiha haqida qisqacha"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <Select
                label="Dasturlash tili"
                value={formData.language}
                onValueChange={(v) => setFormData({ ...formData, language: v as any })}
                options={languageOptions}
              />
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_public"
                  checked={formData.is_public}
                  onChange={(e) => setFormData({ ...formData, is_public: e.target.checked })}
                  className="rounded border-input"
                />
                <label htmlFor="is_public" className="text-sm">
                  Ommaviy loyiha (boshqalarning ko'rishi uchun)
                </label>
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Bekor qilish
                </Button>
                <Button type="submit" isLoading={creating}>
                  Yaratish
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  )
}

// Components
function ProjectCard({ project, onDelete }: { project: ProjectListItem; onDelete: (id: number) => void }) {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg truncate max-w-[200px]">{project.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{project.language}</p>
            </div>
          </div>
          <Badge variant={project.is_public ? "success" : "secondary"} size="sm">
            {project.is_public ? "Ommaviy" : "Shaxsiy"}
          </Badge>
        </div>
        {project.description && (
          <CardDescription className="mt-2 line-clamp-2">{project.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between">
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
          <span className="flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" />
            {project.file_count} fayl
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {formatDistanceToNow(new Date(project.updated_at), { addSuffix: true })}
          </span>
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Link href={`/projects/${project.id}`} className="flex items-center gap-1 text-sm text-primary hover:underline">
            <ExternalLink className="h-3.5 w-3.5" />
            Ko'rish
          </Link>
          <button
            onClick={(e) => { e.preventDefault(); onDelete(project.id) }}
            className="text-muted-foreground hover:text-destructive p-1 rounded"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  action 
}: { 
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  action: React.ReactNode
}) {
  return (
    <div className="text-center py-16">
      <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-muted flex items-center justify-center">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground mb-6">{description}</p>
      <div className="flex justify-center">{action}</div>
    </div>
  )
}

function Modal({ isOpen, onClose, children }: { isOpen: boolean; onClose: () => void; children: React.ReactNode }) {
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-md bg-card rounded-xl shadow-xl p-6 animate-slide-up">
        {children}
      </div>
    </div>
  )
}