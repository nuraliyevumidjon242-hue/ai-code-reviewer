"use client"

import { Suspense, useEffect, useState, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { api, chatApi } from "@/lib/api"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { Badge } from "@/components/ui/Badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs"
import { 
  MessageSquare, 
  Plus, 
  Send, 
  Loader2, 
  Brain, 
  GraduationCap, 
  Code, 
  Sparkles,
  Trash2,
  MoreVertical,
  ExternalLink,
  Copy,
  CheckCircle,
} from "lucide-react"
import { ChatSession, ChatMessage } from "@/types"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import ReactMarkdown from "react-markdown"
import toast from "react-hot-toast"

const skillLevelOptions = [
  { value: "beginner", label: "Beginner (Boshlang'ich)" },
  { value: "intermediate", label: "Intermediate (O'rta)" },
  { value: "advanced", label: "Advanced (Yuqori)" },
]

const languageOptions = [
  { value: "uz", label: "O'zbek" },
  { value: "en", label: "English" },
]

export default function TutorPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center" />}>
      <TutorContent />
    </Suspense>
  )
}

function TutorContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading: authLoading } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [showNewSession, setShowNewSession] = useState(false)
  const [newSessionData, setNewSessionData] = useState<{
    title: string
    language: "uz" | "en"
    skill_level: "beginner" | "intermediate" | "advanced"
  }>({
    title: "",
    language: "uz",
    skill_level: "beginner",
  })
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      fetchSessions()
      
      // Check for review_id in URL
      const reviewId = searchParams.get("review_id")
      if (reviewId) {
        openSessionForReview(parseInt(reviewId))
      }
    }
  }, [user, searchParams])

  useEffect(() => {
    if (activeSession) {
      fetchMessages(activeSession.id)
    }
  }, [activeSession])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchSessions = async () => {
    try {
      const res = await chatApi.listSessions({ page_size: 20 })
      setSessions(res.data.items)
    } catch (error) {
      console.error("Failed to fetch sessions:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchMessages = async (sessionId: number) => {
    try {
      const msgs = await chatApi.getMessages(sessionId, 50)
      setMessages(msgs.data)
    } catch (error) {
      console.error("Failed to fetch messages:", error)
    }
  }

  const openSessionForReview = async (reviewId: number) => {
    try {
      const res = await chatApi.sendMessage({
        message: "Bu kod tahlili haqida gaplashmoqchiman",
        review_id: reviewId,
        language: "uz",
        skill_level: "beginner",
      })
      const session = res.data.session
      setActiveSession(session)
      setMessages([res.data.message])
      await fetchSessions()
    } catch (error) {
      toast.error("Sessiya ochishda xatolik")
    }
  }

  const createSession = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSessionData.title.trim()) {
      toast.error("Sessiya nomi majburiy")
      return
    }
    
    try {
      const { data: session } = await chatApi.createSession({
        title: newSessionData.title,
        language: newSessionData.language,
        skill_level: newSessionData.skill_level,
      })
      setSessions([session, ...sessions])
      setActiveSession(session)
      setShowNewSession(false)
      setNewSessionData({ title: "", language: "uz", skill_level: "beginner" })
    } catch (error) {
      toast.error("Sessiya yaratishda xatolik")
    }
  }

  const handleSend = async () => {
    if (!input.trim() || sending || !activeSession) return
    
    const userMessage = input
    setInput("")
    setMessages(prev => [...prev, { 
      id: Date.now(), 
      role: "user", 
      content: userMessage, 
      created_at: new Date().toISOString() 
    }])
    setSending(true)

    try {
      const res = await chatApi.sendMessage({
        message: userMessage,
        session_id: activeSession.id,
        language: activeSession.language,
        skill_level: activeSession.skill_level,
      })
      
      setMessages(prev => [...prev, res.data.message])
    } catch (error) {
      toast.error("Xatolik yuz berdi")
      setMessages(prev => [...prev, { 
        id: Date.now() + 1, 
        role: "assistant", 
        content: "Kechirasiz, javob berishda xatolik yuz berdi.", 
        created_at: new Date().toISOString() 
      }])
    } finally {
      setSending(false)
    }
  }

  const deleteSession = async (id: number, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm("Ushbu suhbatni o'chirishga ishonchingiz komilmi?")) return
    
    try {
      await chatApi.deleteSession(id)
      setSessions(prev => prev.filter(s => s.id !== id))
      if (activeSession?.id === id) {
        setActiveSession(null)
        setMessages([])
      }
      toast.success("Suhbat o'chirildi")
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
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-80 border-r border-border bg-card flex flex-col hidden lg:flex">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">AI O'qituvchi</h2>
            <Button variant="ghost" size="sm" onClick={() => setShowNewSession(true)}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {sessions.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 px-4">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">Hozircha suhbatlar yo'q</p>
              <Button variant="outline" className="mt-2 w-full" onClick={() => setShowNewSession(true)}>
                Yangi suhbat boshlash
              </Button>
            </div>
          ) : (
            sessions.map((session) => (
              <SessionItem 
                key={session.id} 
                session={session} 
                isActive={activeSession?.id === session.id}
                onClick={() => setActiveSession(session)}
                onDelete={deleteSession}
              />
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10 lg:border-l">
          <div className="flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="lg:hidden">
                <MessageSquare className="h-5 w-5" />
              </Button>
              {activeSession ? (
                <div>
                  <h3 className="font-medium truncate max-w-xs">{activeSession.title}</h3>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" size="sm">{activeSession.language.toUpperCase()}</Badge>
                    <Badge variant="outline" size="sm">{activeSession.skill_level}</Badge>
                    {activeSession.review_id && (
                      <Badge variant="secondary" size="sm">
                        <ExternalLink className="h-3 w-3 mr-1" />
                        Tahlil: {activeSession.review_id}
                      </Badge>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center text-muted-foreground">
                  <p>Suhbat tanlang yoki yangisini boshlang</p>
                </div>
              )}
            </div>
            {activeSession && (
              <div className="flex items-center gap-2">
                <Select
                  value={activeSession.language}
                  onValueChange={(v) => updateSession(activeSession.id, { language: v })}
                  options={languageOptions}
                  className="w-32"
                />
                <Select
                  value={activeSession.skill_level}
                  onValueChange={(v) => updateSession(activeSession.id, { skill_level: v })}
                  options={skillLevelOptions}
                  className="w-40"
                />
              </div>
            )}
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!activeSession ? (
            <WelcomeScreen onNewChat={() => setShowNewSession(true)} />
          ) : messages.length === 0 ? (
            <EmptyChatState session={activeSession} onSendMessage={handleSend} />
          ) : (
            <>
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
              {sending && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        {activeSession && (
          <div className="border-t border-border bg-background/80 backdrop-blur-sm p-4">
            <div className="flex gap-2 max-w-3xl mx-auto">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSend())}
                placeholder="Savolingizni yozing... (Shift+Enter = yangi qator)"
                className="flex-1 h-10 px-4 rounded-lg border border-input bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                disabled={sending}
              />
              <Button onClick={handleSend} disabled={sending || !input.trim()} size="lg">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Maslahat: "Bu xato nima uchun?", "Yaxshi variantini ko'rsat", "Mashq ber" deb so'rang
            </p>
          </div>
        )}
      </div>

      {/* New Session Modal */}
      {showNewSession && (
        <Modal onClose={() => setShowNewSession(false)} isOpen>
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Yangi Suhbat Boshlash</h2>
            <form onSubmit={createSession} className="space-y-4">
              <Input
                label="Sessiya nomi"
                placeholder="Masalan: Python funksiyalar"
                value={newSessionData.title}
                onChange={(e) => setNewSessionData({ ...newSessionData, title: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Til"
                  value={newSessionData.language}
                  onValueChange={(v) => setNewSessionData({ ...newSessionData, language: v as "uz" | "en" })}
                  options={languageOptions}
                />
                <Select
                  label="Daraja"
                  value={newSessionData.skill_level}
                  onValueChange={(v) => setNewSessionData({ ...newSessionData, skill_level: v as "beginner" | "intermediate" | "advanced" })}
                  options={skillLevelOptions}
                />
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <Button type="button" variant="outline" onClick={() => setShowNewSession(false)}>
                  Bekor qilish
                </Button>
                <Button type="submit">
                  Boshlash
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  )
}

const updateSession = async (id: number, data: { language?: string; skill_level?: string }) => {
  try {
    await api.patch(`/api/chat/sessions/${id}`, data)
  } catch (error) {
    console.error("Failed to update session:", error)
  }
}

function SessionItem({ 
  session, 
  isActive, 
  onClick, 
  onDelete 
}: { 
  session: ChatSession
  isActive: boolean
  onClick: () => void
  onDelete: (id: number, e: React.MouseEvent) => void
}) {
  return (
    <div className="relative group">
      <button
        onClick={onClick}
        className={`w-full text-left p-3 rounded-lg transition-colors ${
          isActive 
            ? "bg-primary/10 text-primary" 
            : "hover:bg-muted text-foreground"
        }`}
      >
        <div className="flex items-start gap-2">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
            isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          }`}>
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium truncate">{session.title}</p>
            <p className="text-xs text-muted-foreground">
              {session.message_count} xabar • {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
            </p>
          </div>
        </div>
      </button>
      <button
        onClick={(event) => onDelete(session.id, event)}
        className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-1 rounded transition-opacity"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}

function WelcomeScreen({ onNewChat }: { onNewChat: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-8">
      <div className="mx-auto mb-6 w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
        <Brain className="h-10 w-10 text-primary" />
      </div>
      <h2 className="text-2xl font-bold mb-2">AI Dasturlash O'qituvchisi</h2>
      <p className="text-muted-foreground mb-8 max-w-md">
        Kodlaringizni tushuntiring, xatolarni o'rganing, mashqlar bajaring va 
        professional dasturchi bo'ling. AI o'qituvchi doim sizning yoningizda.
      </p>
      <div className="grid sm:grid-cols-3 gap-4 w-full max-w-md mb-8">
        {[
          { icon: Code, title: "Kod Tushuntirish", desc: "Qator-qator kodni o'rganing" },
          { icon: Sparkles, title: "Xatolarni Hal Qilish", desc: "Nima uchun xato yuz berdi?" },
          { icon: GraduationCap, title: "Mashqlar", desc: "Amaliyot uchun topshiriqlar" },
        ].map((item, i) => (
          <Card key={i} className="text-left hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
                <item.icon className="h-5 w-5" />
              </div>
              <h4 className="font-medium mb-1">{item.title}</h4>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Button size="lg" onClick={onNewChat} className="w-full max-w-md">
        <Plus className="h-4 w-4 mr-2" />
        Yangi Suhbat Boshlash
      </Button>
    </div>
  )
}

function EmptyChatState({ session, onSendMessage }: { session: ChatSession; onSendMessage: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 text-center px-8">
      <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-muted flex items-center justify-center">
        <Brain className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium mb-1">"{session.title}"</h3>
      <p className="text-muted-foreground mb-6 max-w-md">
        AI o'qituvchi bilan suhbatni boshlang. Kod haqida savol bering, 
        xatolarni tushuntiring yoki yangi mavzu o'rganing.
      </p>
      <div className="flex flex-wrap gap-2 justify-center">
        {[
          "Bu kod qanday ishlaydi?",
          "Xatolarni tushuntirib ber",
          "Yaxshi variantini ko'rsat",
          "Menga mashq ber",
        ].map((suggestion, i) => (
          <Button key={i} variant="outline" size="sm" onClick={() => {
            // We'll need to set input and send - simplified for now
          }}>
            {suggestion}
          </Button>
        ))}
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user"
  
  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      }`}>
        {isUser ? (
          <span className="text-xs font-medium">{message.content.slice(0,1).toUpperCase()}</span>
        ) : (
          <Brain className="h-4 w-4" />
        )}
      </div>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
        isUser 
          ? "bg-primary text-primary-foreground rounded-br-none" 
          : "bg-muted text-foreground rounded-bl-none"
      }`}>
        <ReactMarkdown 
          components={{
            code: ({ node, children, ...props }) => {
              const isInline = node?.children?.length === 1 && 
                node.children[0].type === "text" && 
                !node.children[0].value?.includes("\n")
              if (isInline) {
                return <code className="bg-muted/50 px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>
              }
              return (
                <pre className="bg-muted/50 p-3 rounded-lg overflow-x-auto my-2">
                  <code className="font-mono text-sm">{children}</code>
                </pre>
              )
            },
          }}
        >
          {message.content}
        </ReactMarkdown>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
      <div className="bg-muted rounded-2xl px-4 py-3 rounded-bl-none max-w-[80%]">
        <div className="flex gap-1">
          <span className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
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