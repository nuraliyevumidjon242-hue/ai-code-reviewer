"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { api, reviewApi } from "@/lib/api"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Select } from "@/components/ui/Select"
import { 
  Code, 
  Search, 
  Filter, 
  Download, 
  Trash2, 
  Eye,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { ReviewListItem, ReviewStatus } from "@/types"
import Link from "next/link"
import { formatDistanceToNow, format } from "date-fns"
import toast from "react-hot-toast"

const statusOptions = [
  { value: "", label: "Barcha statuslar" },
  { value: "completed", label: "Yakunlangan" },
  { value: "processing", label: "Jarayonda" },
  { value: "failed", label: "Xato" },
  { value: "pending", label: "Kutilmoqda" },
]

const languageOptions = [
  { value: "", label: "Barcha tillar" },
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
]

export default function HistoryPage() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [reviews, setReviews] = useState<ReviewListItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [filters, setFilters] = useState({
    status: "" as string,
    language: "" as string,
    search: "",
  })

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      fetchReviews()
    }
  }, [user, page, filters])

  const fetchReviews = async () => {
    setIsLoading(true)
    try {
      const params: any = { page, page_size: 20 }
      if (filters.status) params.status = filters.status
      if (filters.language) params.language = filters.language
      
      const res = await reviewApi.list(params)
      setReviews(res.data.items)
      setTotalPages(res.data.total_pages)
      setTotal(res.data.total)
    } catch (error) {
      toast.error("Tahlillarni yuklashda xatolik")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Ushbu tahlilni o'chirishga ishonchingiz komilmi?")) return
    
    try {
      await api.delete(`/api/review/${id}`)
      toast.success("Tahlil o'chirildi")
      fetchReviews()
    } catch (error) {
      toast.error("O'chirishda xatolik")
    }
  }

  const handleExport = async () => {
    try {
      const res = await api.get("/api/review/", { 
        params: { ...filters, page_size: 1000 },
        responseType: "blob"
      })
      
      const blob = new Blob([res.data], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `reviews-${format(new Date(), "yyyy-MM-dd")}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success("Eksport qilindi")
    } catch (error) {
      toast.error("Eksport qilishda xatolik")
    }
  }

  const getStatusBadge = (status: ReviewStatus) => {
    switch (status) {
      case "completed":
        return <Badge variant="success">Yakunlandi</Badge>
      case "processing":
        return <Badge variant="warning"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Jarayonda</Badge>
      case "failed":
        return <Badge variant="destructive">Xato</Badge>
      default:
        return <Badge variant="default">Kutilmoqda</Badge>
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
                <span>Tahlil Tarixi</span>
              </Link>
              <nav className="hidden md:flex items-center gap-4 text-sm">
                <Link href="/review" className="text-muted-foreground hover:text-foreground">Tahlil</Link>
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">Dashboard</Link>
                <Link href="/projects" className="text-muted-foreground hover:text-foreground">Loyihalar</Link>
                <Link href="/history" className="font-medium text-primary">Tarix</Link>
                <Link href="/tutor" className="text-muted-foreground hover:text-foreground">AI O'qituvchi</Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleExport}>
                <Download className="h-4 w-4 mr-1" />
                Eksport
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Fayl nomi yoki xulosa bo'yicha qidirish..."
                  value={filters.search}
                  onChange={(e) => {
                    setFilters({ ...filters, search: e.target.value })
                    setPage(1)
                  }}
                  className="w-full pl-10 pr-4 h-10 rounded-lg border border-input bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <Select
                value={filters.status}
                onValueChange={(status) => {
                  setFilters({ ...filters, status })
                  setPage(1)
                }}
                options={statusOptions}
                className="w-40"
              />
              <Select
                value={filters.language}
                onValueChange={(language) => {
                  setFilters({ ...filters, language })
                  setPage(1)
                }}
                options={languageOptions}
                className="w-40"
              />
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-sm text-muted-foreground">Jami: {total}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <EmptyState
            icon={Code}
            title="Tahlillar topilmadi"
            description={filters.status || filters.language || filters.search 
              ? "Filtrlaringizni o'zgartiring yoki boshqacha qidiruv urinib ko'ring" 
              : "Hozircha hech qanday kod tahlili amalga oshirilmagan"}
            action={<Link href="/review"><Button>Birinchi Tahlilni Boshlash</Button></Link>}
          />
        ) : (
          <>
            <div className="space-y-3 mb-6">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} onDelete={handleDelete} />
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
                  <ChevronLeft className="h-4 w-4" />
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
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

function ReviewCard({ review, onDelete }: { review: ReviewListItem; onDelete: (id: number) => void }) {
  const getStatusBadge = (status: ReviewStatus) => {
    switch (status) {
      case "completed":
        return <Badge variant="success">Yakunlandi</Badge>
      case "processing":
        return <Badge variant="warning"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Jarayonda</Badge>
      case "failed":
        return <Badge variant="destructive">Xato</Badge>
      default:
        return <Badge variant="default">Kutilmoqda</Badge>
    }
  }

  return (
    <Link href={`/review/${review.id}`} className="block">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                <Code className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">{review.filename || "Kod tahlili"}</p>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground mt-1">
                  <Badge variant="outline" className="gap-1">
                    <Code className="h-3 w-3" />
                    {review.language}
                  </Badge>
                  <span>{formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-4 flex-shrink-0">
              {review.score !== null && (
                <div className="text-right">
                  <p className="text-2xl font-bold text-foreground">{review.score}/100</p>
                  <p className="text-xs text-muted-foreground">Ball</p>
                </div>
              )}
              <div className="flex flex-col items-end gap-1">
                {getStatusBadge(review.status)}
                <button
                  onClick={(e) => { e.preventDefault(); onDelete(review.id) }}
                  className="text-muted-foreground hover:text-destructive p-1 rounded"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
          
          {review.summary && (
            <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{review.summary}</p>
          )}
        </CardContent>
      </Card>
    </Link>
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