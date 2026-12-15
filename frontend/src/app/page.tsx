"use client"

import Link from "next/link"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { 
  Code, 
  Brain, 
  Zap, 
  GraduationCap, 
  Shield, 
  BarChart,
  ArrowRight,
  Github,
  Chrome
} from "lucide-react"

const features = [
  {
    icon: Code,
    title: "AI Kod Tahlili",
    description: "Sintaksis, mantiqiy xatolar, xavfsizlik va samaradorlik bo'yicha to'liq kod reviyusi",
  },
  {
    icon: Brain,
    title: "Interaktiv AI O'qituvchi",
    description: "Virtual dasturlash ustozidan savol-javob, kodni qatorma-qator tushuntirish va mashqlar",
  },
  {
    icon: Zap,
    title: "Big O Murakkablik",
    description: "AST va statik tahlil asosida vaqt va xotira murakkabligini aniq baholash",
  },
  {
    icon: GraduationCap,
    title: "Shaxsiy O'quv Yo'li",
    description: "Bilim darajangizga moslashuvchan tushuntirish va mustaqil yechim topishga yo'naltirish",
  },
  {
    icon: Shield,
    title: "Xavfsizlik Avval",
    description: "Kod izolyatsiyalangan muhitda tahlil qilinadi, ma'lumotlaringiz himoyalangan",
  },
  {
    icon: BarChart,
    title: "Tahlil Tarixi",
    description: "Barcha reviyular saqlanib, o'sishingiz kuzatiladi va statistika ko'rsatiladi",
  },
]

const languages = [
  { name: "Python", icon: "🐍", color: "text-yellow-500" },
  { name: "JavaScript", icon: "🟨", color: "text-yellow-600" },
  { name: "TypeScript", icon: "🔷", color: "text-blue-500" },
]

export default function HomePage() {
  const { user, isLoading } = useAuth()

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary">
              <Code className="h-6 w-6" />
              <span>AI Code Reviewer</span>
            </Link>
            
            <div className="hidden md:flex items-center gap-6">
              <Link href="/review" className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors">
                Kod Tahlili
              </Link>
              <Link href="/tutor" className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors">
                AI O'qituvchi
              </Link>
              <Link href="/projects" className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors">
                Loyihalar
              </Link>
              <Link href="/history" className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors">
                Tarix
              </Link>
            </div>

            <div className="flex items-center gap-3">
              {isLoading ? (
                <div className="h-10 w-24 animate-pulse bg-muted rounded-lg" />
              ) : user ? (
                <div className="flex items-center gap-3">
                  <Link href="/dashboard">
                    <Button variant="ghost" size="sm">Dashboard</Button>
                  </Link>
                  <Link href="/review">
                    <Button size="sm">Yangi Tahlil</Button>
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Link href="/login">
                    <Button variant="ghost" size="sm">Kirish</Button>
                  </Link>
                  <Link href="/register">
                    <Button size="sm">Ro'yxatdan o'tish</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              Yangi: Google Gemini AI integratsiyasi
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground mb-6">
              AI yordamida <span className="text-primary">kod tahlili</span> va
              <br />
              <span className="text-primary">interaktiv o'qitish</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Dasturchilar va o'rganuvchilar uchun yaratilgan platforma. Kodiz xatolarni toping,
              optimallashtiring, Big O murakkabligini bilib oling va AI ustoz bilan o'rganing.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Link href="/review">
                <Button size="lg" className="gap-2 px-8 py-3 text-lg">
                  Kodni Tahlil Qilish
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/tutor">
                <Button size="lg" variant="outline" className="gap-2 px-8 py-3 text-lg">
                  AI O'qituvchini Sinab Ko'rish
                </Button>
              </Link>
            </div>

            {/* Language badges */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
              <span className="text-muted-foreground">Qo'llab-quvvatlanadigan tillar:</span>
              {languages.map((lang) => (
                <span key={lang.name} className={`inline-flex items-center gap-1 px-3 py-1 rounded-full bg-muted ${lang.color} font-medium`}>
                  {lang.icon} {lang.name}
                </span>
              ))}
            </div>
          </div>

          {/* Floating code preview */}
          <div className="mt-16 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10 h-32 bottom-0 top-auto" />
            <div className="rounded-xl border border-border bg-card shadow-2xl overflow-hidden max-w-4xl mx-auto">
              <div className="flex items-center gap-2 px-4 py-3 bg-muted border-b border-border">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <div className="flex-1 text-center text-sm text-muted-foreground font-mono">main.py</div>
              </div>
              <pre className="p-6 overflow-x-auto max-h-96"><code className="text-sm font-mono leading-relaxed">{
`def fibonacci(n: int) -> list[int]:
    \"\"\"Fibonacci ketma-ketligini hisoblaydi.\"\"\"
    if n <= 0:
        return []
    elif n == 1:
        return [0]
    
    fib = [0, 1]
    for i in range(2, n):
        fib.append(fib[-1] + fib[-2])
    return fib

# AI tahlil natijasi:
# ✓ O(n) vaqt murakkabligi
# ✓ O(n) xotira murakkabligi  
# ⚠ Katta n uchun generator ishlatish tavsiya etiladi
# 💡 yield bilan xotira tejash mumkin`
}</code></pre>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 lg:py-28 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Nima uchun AI Code Reviewer?
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Professional dasturchilar va boshlang'ichlar uchun mo'ljallangan,
              sun'iy intellekt quvvatidagi to'liq kod tahlil va o'quv platformasi
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow duration-300 h-full">
                <div className="p-6">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Qanday ishlaydi?
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Uch bosqichda professional kod tahlili oling
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                title: "Kodni Kiriting",
                description: "Monaco Editor'da kod yozing, fayl yuklang yoki loyihadan tanlang. Python, JavaScript, TypeScript qo'llab-quvvatlanadi.",
                icon: Code,
              },
              {
                step: "02",
                title: "AI Tahlil Qilishi",
                description: "Statik tahlil (Ruff, Pylint, ESLint) va AI (Gemini) birgalikda xatolarni, xavfsizlik zaifliklarini va optimallashtirish imkoniyatlarini topadi.",
                icon: Brain,
              },
              {
                step: "03",
                title: "Natijani O'rganing",
                description: "Har bir xato uchun qator, sabab, yechim va tuzatilgan kod varianti. AI O'qituvchi bilan savol-javob qiling va mustaqil yechim toping.",
                icon: GraduationCap,
              },
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="absolute -left-4 md:left-1/2 -translate-x-1/2 top-0 w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center text-2xl font-bold">
                  {item.step}
                </div>
                <div className="pt-16 text-center md:text-left">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mx-auto md:mx-0 mb-4">
                    <item.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{item.title}</h3>
                  <p className="text-muted-foreground">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-28 bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Bugun o'qishni boshlang
          </h2>
          <p className="text-lg text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
              Bepul ro'yxatdan o'ting va AI yordamida kodiz sifatini oshiring, 
              xatolarni o'rganing va professional dasturchi bo'ling.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg" className="gap-2 px-8 py-3 text-lg bg-primary-foreground text-primary hover:bg-primary-foreground/90">
                Bepul Ro'yxatdan O'tish
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/review">
              <Button size="lg" variant="outline" className="gap-2 px-8 py-3 text-lg border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10">
                Mehmon sifatida sinab ko'rish
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-foreground mb-4">AI Code Reviewer</h4>
              <p className="text-sm text-muted-foreground">
                Dasturchilar va o'rganuvchilar uchun sun'iy intellekt asosida kod tahlili va interaktiv o'quv platformasi.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Havolalar</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/review" className="hover:text-primary transition-colors">Kod Tahlili</Link></li>
                <li><Link href="/tutor" className="hover:text-primary transition-colors">AI O'qituvchi</Link></li>
                <li><Link href="/projects" className="hover:text-primary transition-colors">Loyihalar</Link></li>
                <li><Link href="/history" className="hover:text-primary transition-colors">Tarix</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Resurslar</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/docs" className="hover:text-primary transition-colors">Hujjatlar</Link></li>
                <li><Link href="/api/docs" className="hover:text-primary transition-colors">API Docs</Link></li>
                <li><Link href="/privacy" className="hover:text-primary transition-colors">Maxfiylik</Link></li>
                <li><Link href="/terms" className="hover:text-primary transition-colors">Shartlar</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Aloqa</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Github className="h-4 w-4" />
                  <a href="https://github.com" target="_blank" rel="noopener" className="hover:text-primary transition-colors">GitHub</a>
                </li>
                <li className="flex items-center gap-2">
                  <Chrome className="h-4 w-4" />
                  <a href="https://discord.com" target="_blank" rel="noopener" className="hover:text-primary transition-colors">Discord</a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <a href="mailto:support@aicodereviewer.uz" className="hover:text-primary transition-colors">Email</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-border text-center text-sm text-muted-foreground">
            © 2024 AI Code Reviewer. Barcha huquqlar himoyalangan.
          </div>
        </div>
      </footer>
    </div>
  )
}

// Need to import Mail icon
import { Mail } from "lucide-react"