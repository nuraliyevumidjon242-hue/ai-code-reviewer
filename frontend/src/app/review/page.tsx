"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import dynamic from "next/dynamic"
import { useAuth } from "@/context/AuthContext"
import { chatApi, reviewApi } from "@/lib/api"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Select } from "@/components/ui/Select"
import { Badge } from "@/components/ui/Badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs"
import { Textarea } from "@/components/ui/Textarea"
import { 
  Play, 
  Copy, 
  FileText, 
  Upload, 
  Download, 
  Trash2, 
  Save, 
  RefreshCw,
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  HelpCircle,
  GraduationCap,
  Zap,
  Brain,
  BarChart,
  ChevronRight,
  Loader2,
  User,
  Send,
} from "lucide-react"
import { CodeReviewRequest, CodeReview, ReviewIssue, Complexity, OptimizedCode } from "@/types"
import { clsx } from "clsx"
import toast from "react-hot-toast"
import ReactMarkdown from "react-markdown"

// Monaco Editor dynamic import (client-side only)
const MonacoEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.Editor),
  { ssr: false, loading: () => <EditorLoading /> }
)

function EditorLoading() {
  return (
    <div className="h-[400px] rounded-lg border border-border bg-muted flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  )
}

const languageOptions = [
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
]

const skillLevelOptions = [
  { value: "beginner", label: "Beginner (Boshlang'ich)" },
  { value: "intermediate", label: "Intermediate (O'rta)" },
  { value: "advanced", label: "Advanced (Yuqori)" },
]

const severityColors: Record<string, "default" | "destructive" | "warning" | "success" | "info"> = {
  critical: "destructive",
  high: "destructive",
  medium: "warning",
  low: "info",
  info: "default",
}

const severityIcons = {
  critical: XCircle,
  high: AlertTriangle,
  medium: Info,
  low: HelpCircle,
  info: HelpCircle,
}

export default function ReviewPage() {
  const { user, isLoading: authLoading } = useAuth()
  const [code, setCode] = useState("")
  const [language, setLanguage] = useState<"python" | "javascript" | "typescript">("python")
  const [skillLevel, setSkillLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner")
  const [filename, setFilename] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [review, setReview] = useState<CodeReview | null>(null)
  const [activeTab, setActiveTab] = useState<"issues" | "complexity" | "optimized" | "tutor">("issues")
  const editorRef = useRef<any>(null)
  const [editorMounted, setEditorMounted] = useState(false)

  // Handle editor mount
  const handleEditorMount = useCallback((editor: any, monaco: any) => {
    editorRef.current = editor
    setEditorMounted(true)
    
    // Add custom decorations for review issues
    if (review?.issues) {
      decorateIssues(editor, monaco, review.issues)
    }
  }, [review?.issues])

  // Decorate issues in editor
  const decorateIssues = (editor: any, monaco: any, issues: ReviewIssue[]) => {
    const decorations = issues
      .filter((issue) => issue.line_start && issue.line_start > 0)
      .map((issue) => ({
        range: new monaco.Range(
          issue.line_start!,
          issue.column_start || 1,
          issue.line_end || issue.line_start!,
          issue.column_end || 100
        ),
        options: {
          isWholeLine: false,
          className: `issue-decoration issue-${issue.severity}`,
          hoverMessage: { value: `${issue.title}\n${issue.explanation}` },
          glyphMarginClassName: `issue-glyph issue-${issue.severity}`,
        },
      }))
    
    editor.deltaDecorations([], decorations)
  }

  // Load sample code
  const loadSample = (lang: "python" | "javascript" | "typescript") => {
    const samples: Record<string, string> = {
      python: `def fibonacci(n: int) -> list[int]:
    """Fibonacci ketma-ketligini hisoblaydi."""
    if n <= 0:
        return []
    elif n == 1:
        return [0]
    
    fib = [0, 1]
    for i in range(2, n):
        fib.append(fib[-1] + fib[-2])
    return fib

# Test
print(fibonacci(10))

# Xavfsizlik muammosi: eval ishlatish
user_input = input("Kod kiriting: ")
eval(user_input)  # XAVFSIZLIK XATOSI!`,

      javascript: `function fibonacci(n) {
    if (n <= 0) return [];
    if (n === 1) return [0];
    
    const fib = [0, 1];
    for (let i = 2; i < n; i++) {
        fib.push(fib[i - 1] + fib[i - 2]);
    }
    return fib;
}

// Samaradorlik muammosi: ichma-ich sikl
function findDuplicates(arr) {
    const duplicates = [];
    for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
            if (arr[i] === arr[j]) {
                duplicates.push(arr[i]);
            }
        }
    }
    return duplicates;
}

// Xavfsizlik: innerHTML bilan XSS
element.innerHTML = userInput;`,

      typescript: `interface User {
    id: number;
    name: string;
    email: string;
    role: "admin" | "user" | "guest";
}

function getUsers(): Promise<User[]> {
    return fetch("/api/users").then(res => res.json());
}

// Tip xatosi: any tipi
function processData(data: any) {
    return data.map((item: any) => item.value * 2);
}

// Null xavfsizligi
function getUserName(user: User | null): string {
    return user.name; // Xato: user null bo'lishi mumkin
}`,
    }
    
    setCode(samples[lang])
    setLanguage(lang)
    setFilename(`main.${lang === "typescript" ? "ts" : lang === "python" ? "py" : "js"}`)
  }

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const ext = file.name.split(".").pop()?.toLowerCase()
    const langMap: Record<string, "python" | "javascript" | "typescript"> = {
      py: "python",
      js: "javascript",
      ts: "typescript",
      jsx: "javascript",
      tsx: "typescript",
    }
    
    if (ext && langMap[ext]) {
      setLanguage(langMap[ext])
    }
    setFilename(file.name)

    const reader = new FileReader()
    reader.onload = (e) => {
      setCode(e.target?.result as string)
    }
    reader.readAsText(file)
  }

  // Analyze code
  const handleAnalyze = async () => {
    if (!code.trim()) {
      toast.error("Kod kiriting yoki fayl yuklang")
      return
    }

    if (!user) {
      toast.error("Tahlil uchun tizimga kiring")
      return
    }

    setIsAnalyzing(true)
    try {
      const request: CodeReviewRequest = {
        code,
        language,
        filename: filename || `main.${language === "typescript" ? "ts" : language === "python" ? "py" : "js"}`,
        skill_level: skillLevel,
      }
      
      const response = await reviewApi.analyze(request)
      setReview(response.data)
      setActiveTab("issues")
      toast.success("Tahlil yakunlandi!")
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Tahlil qilishda xatolik")
    } finally {
      setIsAnalyzing(false)
    }
  }

  // Copy code
  const copyCode = async () => {
    await navigator.clipboard.writeText(code)
    toast.success("Kod nusxalandi")
  }

  // Clear code
  const clearCode = () => {
    setCode("")
    setReview(null)
    setFilename("")
  }

  // Download report
  const downloadReport = () => {
    if (!review) return
    
    const report = `# AI Code Review Report\n\n` +
      `**Language:** ${review.language}\n` +
      `**Status:** ${review.status}\n` +
      `**Score:** ${review.score || "N/A"}/100\n\n` +
      `## Summary\n${review.summary || "No summary"}\n\n` +
      `## Issues (${review.issues.length})\n\n` +
      review.issues.map((issue, i) => 
        `### ${i + 1}. [${issue.severity.toUpperCase()}] ${issue.title}\n` +
        `**Type:** ${issue.type}\n` +
        `**Line:** ${issue.line_start || "N/A"}\n` +
        `**Explanation:** ${issue.explanation}\n` +
        `**Suggestion:** ${issue.suggestion}\n`
      ).join("\n") +
      `\n## Complexity\n` +
      `**Time:** ${review.complexity?.time_complexity || "N/A"}\n` +
      `**Space:** ${review.complexity?.space_complexity || "N/A"}\n` +
      `**Confidence:** ${review.complexity?.confidence || "N/A"}`
    
    const blob = new Blob([report], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `code-review-${Date.now()}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-6">
              <a href="/" className="flex items-center gap-2 font-bold text-xl text-primary">
                <span className="text-2xl">🤖</span>
                <span>AI Code Reviewer</span>
              </a>
              <nav className="hidden md:flex items-center gap-4 text-sm">
                <a href="/review" className="font-medium text-primary">Tahlil</a>
                <a href="/tutor" className="text-muted-foreground hover:text-foreground">AI O'qituvchi</a>
                <a href="/projects" className="text-muted-foreground hover:text-foreground">Loyihalar</a>
                <a href="/history" className="text-muted-foreground hover:text-foreground">Tarix</a>
              </nav>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground hidden sm:block">
                    {user.username || user.email.split("@")[0]}
                  </span>
                  <Button variant="ghost" size="sm" asChild>
                    <a href="/dashboard">Dashboard</a>
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <a href="/login">Kirish</a>
                  </Button>
                  <Button size="sm" asChild>
                    <a href="/register">Ro'yxatdan o'tish</a>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-[1fr_400px] gap-6">
          {/* Editor Panel */}
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-card border border-border rounded-xl">
              <div className="flex items-center gap-3">
                <Select
                  value={language}
                  onValueChange={(value) => setLanguage(value as typeof language)}
                  options={languageOptions}
                  placeholder="Til"
                  className="w-40"
                />
                <Select
                  value={skillLevel}
                  onValueChange={(value) => setSkillLevel(value as typeof skillLevel)}
                  options={skillLevelOptions}
                  placeholder="Daraja"
                  className="w-48"
                />
                <input
                  type="file"
                  id="file-upload"
                  accept=".py,.js,.ts,.jsx,.tsx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button variant="outline" size="sm" onClick={() => document.getElementById("file-upload")?.click()}>
                  <Upload className="h-4 w-4 mr-1" />
                  Yuklash
                </Button>
                <Button variant="outline" size="sm" onClick={() => loadSample(language)}>
                  <FileText className="h-4 w-4 mr-1" />
                  Namuna
                </Button>
              </div>
              
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={copyCode}>
                  <Copy className="h-4 w-4 mr-1" />
                  Nusxalash
                </Button>
                <Button variant="ghost" size="sm" onClick={clearCode}>
                  <Trash2 className="h-4 w-4 mr-1" />
                  Tozalash
                </Button>
                <Button 
                  size="lg" 
                  onClick={handleAnalyze} 
                  disabled={isAnalyzing || !code.trim() || !user}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      Tahlil qilinmoqda...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-1" />
                      Tahlil Qilish
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Editor */}
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                {editorMounted ? (
                  <MonacoEditor
                    height="500px"
                    language={language}
                    theme="vs-dark"
                    value={code}
                    onChange={(value) => value && setCode(value)}
                    onMount={handleEditorMount}
                    options={{
                      minimap: { enabled: true },
                      lineNumbers: "on",
                      automaticLayout: true,
                      tabSize: language === "python" ? 4 : 2,
                      wordWrap: "on",
                      bracketPairColorization: { enabled: true },
                      guides: { bracketPairs: true },
                      fontSize: 14,
                      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                      scrollBeyondLastLine: false,
                      smoothScrolling: true,
                      cursorSmoothCaretAnimation: "on",
                    }}
                  />
                ) : (
                  <div className="h-[500px] flex items-center justify-center bg-muted/50">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="space-y-4">
            {review ? (
              <>
                {/* Score Card */}
                <Card className={`border-${review.score && review.score >= 80 ? "green-500" : review.score && review.score >= 60 ? "yellow-500" : "red-500"}/20`}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Umumiy Ball</p>
                        <p className="text-4xl font-bold text-foreground">{review.score || 0}/100</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Status</p>
                        <Badge variant={review.status === "completed" ? "success" : review.status === "failed" ? "destructive" : "warning"}>
                          {review.status}
                        </Badge>
                      </div>
                    </div>
                    {review.summary && (
                      <p className="mt-4 text-sm text-muted-foreground">{review.summary}</p>
                    )}
                  </CardContent>
                </Card>

                {/* Tabs */}
                <Tabs value={activeTab} onChange={(value) => setActiveTab(value as typeof activeTab)} className="space-y-4">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="issues">
                      <AlertTriangle className="h-4 w-4 mr-1" />
                      Xatolar ({review.issues.length})
                    </TabsTrigger>
                    <TabsTrigger value="complexity">
                      <Zap className="h-4 w-4 mr-1" />
                      Big O
                    </TabsTrigger>
                    <TabsTrigger value="optimized">
                      <Brain className="h-4 w-4 mr-1" />
                      Optimallashtirilgan
                    </TabsTrigger>
                    <TabsTrigger value="tutor">
                      <GraduationCap className="h-4 w-4 mr-1" />
                      AI O'qituvchi
                    </TabsTrigger>
                  </TabsList>

                  {/* Issues Tab */}
                  <TabsContent value="issues">
                    <div className="space-y-3 max-h-[500px] overflow-y-auto">
                      {review.issues.length === 0 ? (
                        <div className="text-center py-12">
                          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                          <p className="text-muted-foreground">Xatolar topilmadi! Kod toza.</p>
                        </div>
                      ) : (
                        review.issues.map((issue, index) => (
                          <IssueCard key={index} issue={issue} index={index + 1} />
                        ))
                      )}
                    </div>
                    
                    <div className="flex gap-2 pt-4 border-t border-border">
                      <Button variant="outline" onClick={downloadReport}>
                        <Download className="h-4 w-4 mr-1" />
                        Hisobotni Yuklab Olish
                      </Button>
                      <Button variant="ghost" onClick={() => setActiveTab("tutor")}>
                        <HelpCircle className="h-4 w-4 mr-1" />
                        AI O'qituvchiga Sorash
                      </Button>
                    </div>
                  </TabsContent>

                  {/* Complexity Tab */}
                  <TabsContent value="complexity">
                    <ComplexityCard complexity={review.complexity} />
                  </TabsContent>

                  {/* Optimized Code Tab */}
                  <TabsContent value="optimized">
                    <OptimizedCodeCard optimizedCode={review.optimized_code} />
                  </TabsContent>

                  {/* AI Tutor Tab */}
                  <TabsContent value="tutor">
                    <TutorChatPanel 
                      code={code} 
                      language={language} 
                      review={review}
                      skillLevel={skillLevel}
                    />
                  </TabsContent>
                </Tabs>
              </>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Brain className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Kod tahlil natijalari</h3>
                  <p className="text-muted-foreground mb-6">
                    Kod yozing, "Tahlil Qilish" tugmasini bosing va AI yordamida 
                    xatolar, optimallashtirish va Big O murakkabligi haqida bilib oling.
                  </p>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="p-4 rounded-lg bg-muted">
                      <AlertTriangle className="h-6 w-6 mx-auto text-warning mb-2" />
                      <p className="text-sm font-medium">Xatolar</p>
                      <p className="text-xs text-muted-foreground">Sintaksis, mantiqiy, xavfsizlik</p>
                    </div>
                    <div className="p-4 rounded-lg bg-muted">
                      <Zap className="h-6 w-6 mx-auto text-primary mb-2" />
                      <p className="text-sm font-medium">Big O</p>
                      <p className="text-xs text-muted-foreground">Vaqt va xotira murakkabligi</p>
                    </div>
                    <div className="p-4 rounded-lg bg-muted">
                      <Brain className="h-6 w-6 mx-auto text-success mb-2" />
                      <p className="text-sm font-medium">Optimallashtirish</p>
                      <p className="text-xs text-muted-foreground">Yaxshilangan kod varianti</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

// Issue Card Component
function IssueCard({ issue, index }: { issue: ReviewIssue; index: number }) {
  const SeverityIcon = severityIcons[issue.severity] || Info
  const variant = severityColors[issue.severity] || "default"

  return (
    <Card className="border-l-4 border-l-current">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
            <SeverityIcon className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-foreground">#{index}. {issue.title}</span>
              <Badge variant={variant} size="sm">{issue.severity}</Badge>
              <Badge variant="outline" size="sm">{issue.type}</Badge>
              {issue.line_start && (
                <Badge variant="secondary" size="sm">
                  Qator: {issue.line_start}{issue.line_end && issue.line_end !== issue.line_start ? `-${issue.line_end}` : ""}
                </Badge>
              )}
              {issue.source && (
                <Badge variant="outline" size="sm" className="text-xs">
                  {issue.source === "static" ? "Statik" : "AI"}
                </Badge>
              )}
            </div>
            
            <p className="text-sm text-muted-foreground mb-3">{issue.explanation}</p>
            
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-xs font-medium text-muted-foreground mb-1">Tavsiya:</p>
                <p className="text-sm text-foreground">{issue.suggestion}</p>
              </div>
              
              {issue.code_snippet && (
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Joriy kod:</p>
                  <pre className="text-sm font-mono text-foreground overflow-x-auto"><code>{issue.code_snippet}</code></pre>
                </div>
              )}
              
              {issue.fixed_code_snippet && (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <p className="text-xs font-medium text-green-600 dark:text-green-400 mb-1">Tuzatilgan variant:</p>
                  <pre className="text-sm font-mono text-foreground overflow-x-auto"><code>{issue.fixed_code_snippet}</code></pre>
                </div>
              )}
              
              {(issue.benefit || issue.potential_drawback) && (
                <div className="flex gap-4 text-xs text-muted-foreground">
                  {issue.benefit && (
                    <span className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3 text-green-500" />
                      Foyda: {issue.benefit}
                    </span>
                  )}
                  {issue.potential_drawback && (
                    <span className="flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-yellow-500" />
                      Ehtimoliy kamchilik: {issue.potential_drawback}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Complexity Card Component
function ComplexityCard({ complexity }: { complexity?: Complexity }) {
  if (!complexity) return null

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-muted-foreground mb-1">Vaqt Murakkabligi</p>
            <p className="text-3xl font-bold text-primary font-mono">{complexity.time_complexity || "N/A"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-muted-foreground mb-1">Xotira Murakkabligi</p>
            <p className="text-3xl font-bold text-primary font-mono">{complexity.space_complexity || "N/A"}</p>
          </CardContent>
        </Card>
      </div>

      {complexity.confidence && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Ishonchlilik darajasi</span>
              <Badge variant={complexity.confidence === "high" ? "success" : complexity.confidence === "medium" ? "warning" : "default"}>
                {complexity.confidence}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {(complexity.best_case || complexity.average_case || complexity.worst_case) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kasbiy Holatlar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              {complexity.best_case && (
                <div className="p-3 rounded-lg bg-green-500/10">
                  <p className="text-xs text-muted-foreground">Best Case</p>
                  <p className="font-mono font-medium text-green-600">{complexity.best_case}</p>
                </div>
              )}
              {complexity.average_case && (
                <div className="p-3 rounded-lg bg-blue-500/10">
                  <p className="text-xs text-muted-foreground">Average Case</p>
                  <p className="font-mono font-medium text-blue-600">{complexity.average_case}</p>
                </div>
              )}
              {complexity.worst_case && (
                <div className="p-3 rounded-lg bg-red-500/10">
                  <p className="text-xs text-muted-foreground">Worst Case</p>
                  <p className="font-mono font-medium text-red-600">{complexity.worst_case}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {complexity.details && Object.keys(complexity.details).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tafsilotlar</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {Object.entries(complexity.details).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-muted-foreground">{key.replace(/_/g, " ")}</dt>
                  <dd className="font-mono font-medium">{Array.isArray(value) ? value.length : value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}

      {complexity.limitations && complexity.limitations.length > 0 && (
        <Card className="border-yellow-500/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              Cheklovlar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {complexity.limitations.map((limitation, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="text-yellow-500">•</span>
                  {limitation}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Optimized Code Card Component
function OptimizedCodeCard({ optimizedCode }: { optimizedCode?: OptimizedCode }) {
  if (!optimizedCode) return null

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            Optimallashtirilgan Kod
          </CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted p-4 rounded-lg overflow-x-auto max-h-[300px]">
            <code className="text-sm font-mono">{optimizedCode.optimized_code}</code>
          </pre>
          <div className="flex gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(optimizedCode.optimized_code)}>
              <Copy className="h-4 w-4 mr-1" />
              Nusxalash
            </Button>
          </div>
        </CardContent>
      </Card>

      {optimizedCode.explanation && (
        <Card className="border-blue-500/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-500" />
              Izoh
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ReactMarkdown>{optimizedCode.explanation}</ReactMarkdown>
          </CardContent>
        </Card>
      )}

      {optimizedCode.improvements && optimizedCode.improvements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Yaxshilashlar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {optimizedCode.improvements.map((improvement, i) => (
                <div key={i} className="p-3 rounded-lg bg-muted/50 border">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="info" size="sm">{improvement.type}</Badge>
                    <span className="font-medium">{improvement.description}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded bg-red-500/10">
                      <p className="text-muted-foreground">Oldin</p>
                      <code className="font-mono text-red-600">{improvement.before}</code>
                    </div>
                    <div className="p-2 rounded bg-green-500/10">
                      <p className="text-muted-foreground">Keyin</p>
                      <code className="font-mono text-green-600">{improvement.after}</code>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Tutor Chat Panel Component
function TutorChatPanel({ 
  code, 
  language, 
  review, 
  skillLevel 
}: { 
  code: string
  language: string
  review: CodeReview
  skillLevel: "beginner" | "intermediate" | "advanced"
}) {
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return
    
    const userMessage = input
    setInput("")
    setMessages(prev => [...prev, { role: "user", content: userMessage }])
    setIsLoading(true)

    try {
      const response = await chatApi.sendMessage({
        message: userMessage,
        language: "uz",
        skill_level: skillLevel,
        context: {
          code,
          language,
          review_summary: review.summary,
          issues: review.issues.slice(0, 5),
        },
      })
      
      setMessages(prev => [...prev, { role: "assistant", content: response.data.message.content }])
    } catch (error) {
      toast.error("Xatolik yuz berdi")
      setMessages(prev => [...prev, { role: "assistant", content: "Kechirasiz, javob berishda xatolik yuz berdi. Iltimos, qayta urinib ko'ring." }])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-[500px]">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="font-medium">AI O'qituvchi bilan suhbatlashing</p>
            <p className="text-sm mt-1">Kod haqida savol bering, xatolarni tushuntiring yoki mashq so'rang</p>
          </div>
        )}
        
        {messages.map((msg, i) => (
          <div key={i} className={clsx("flex gap-3", msg.role === "user" && "flex-row-reverse")}>
            <div className={clsx(
              "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
              msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              {msg.role === "user" ? (
                <User className="h-4 w-4" />
              ) : (
                <Brain className="h-4 w-4" />
              )}
            </div>
            <div className={clsx(
              "max-w-[80%] rounded-2xl px-4 py-2",
              msg.role === "user" 
                ? "bg-primary text-primary-foreground rounded-br-none" 
                : "bg-muted text-foreground rounded-bl-none"
            )}>
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <div className="bg-muted rounded-2xl px-4 py-2 rounded-bl-none max-w-[80%]">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      <div className="border-t border-border p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Savolingizni yozing..."
            className="flex-1 h-10 px-3 rounded-lg border border-input bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            disabled={isLoading}
          />
          <Button onClick={handleSend} disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Maslahat: "Bu xato nima uchun yuz berdi?", "Yaxshi variantini ko'rsat", "Mashq ber" deb so'rang
        </p>
      </div>
    </div>
  )
}