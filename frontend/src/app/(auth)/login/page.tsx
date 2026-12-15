"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { Code, Mail, Lock, Github, Chrome } from "lucide-react"
import toast from "react-hot-toast"

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center" />}>
      <LoginForm />
    </Suspense>
  )
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login, loginWithGoogle, loginWithGitHub } = useAuth()
  const callbackUrl = searchParams.get("callbackUrl") || "/review"
  
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.email) newErrors.email = "Email majburiy"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Noto'g'ri email format"
    if (!formData.password) newErrors.password = "Parol majburiy"
    else if (formData.password.length < 8) newErrors.password = "Parol kamida 8 ta belgi bo'lishi kerak"
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return
    
    setIsLoading(true)
    try {
      await login(formData.email, formData.password)
      router.push(callbackUrl)
      router.refresh()
    } catch (error) {
      // Error handled in auth context
    } finally {
      setIsLoading(false)
    }
  }

  const handleOAuthLogin = async (provider: "google" | "github") => {
    setIsLoading(true)
    try {
      if (provider === "google") {
        await loginWithGoogle()
      } else {
        await loginWithGitHub()
      }
    } catch (error) {
      // Error handled in auth context
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Code className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Tizimga Kirish</CardTitle>
          <CardDescription>
            Hisobingizga kiring va AI kod tahlilini boshlang
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* OAuth Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={() => handleOAuthLogin("google")}
              disabled={isLoading}
              className="gap-2"
            >
              <Chrome className="h-4 w-4" />
              Google
            </Button>
            <Button
              variant="outline"
              onClick={() => handleOAuthLogin("github")}
              disabled={isLoading}
              className="gap-2"
            >
              <Github className="h-4 w-4" />
              GitHub
            </Button>
          </div>
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">yoki email bilan</span>
            </div>
          </div>
          
          {/* Email/Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="siz@misol.uz"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              error={errors.email}
              disabled={isLoading}
              leftIcon={<Mail className="h-4 w-4 text-muted-foreground" />}
            />
            
            <Input
              label="Parol"
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              error={errors.password}
              disabled={isLoading}
              leftIcon={<Lock className="h-4 w-4 text-muted-foreground" />}
            />
            
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="rounded border-input" />
                Eslab qolish
              </label>
              <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                Parolni unutdingizmi?
              </Link>
            </div>
            
            <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
              Kirish
            </Button>
          </form>
          
          <p className="text-center text-sm text-muted-foreground">
            Hisobingiz yo'qmi?{" "}
            <Link href="/register" className="text-primary hover:underline font-medium">
              Ro'yxatdan o'ting
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}