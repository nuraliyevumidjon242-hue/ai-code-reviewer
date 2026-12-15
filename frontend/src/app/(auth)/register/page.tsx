"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { Code, Mail, Lock, User, Github, Chrome } from "lucide-react"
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

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center" />}>
      <RegisterForm />
    </Suspense>
  )
}

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { register, loginWithGoogle, loginWithGitHub } = useAuth()
  const callbackUrl = searchParams.get("callbackUrl") || "/review"
  
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    username: "",
    full_name: "",
    skill_level: "beginner",
    language: "uz",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.email) newErrors.email = "Email majburiy"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Noto'g'ri email format"
    if (!formData.password) newErrors.password = "Parol majburiy"
    else if (formData.password.length < 8) newErrors.password = "Parol kamida 8 ta belgi bo'lishi kerak"
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Parollar mos kelmaydi"
    if (formData.username && formData.username.length < 3) newErrors.username = "Foydalanuvchi nomi kamida 3 ta belgi"
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return
    
    setIsLoading(true)
    try {
      await register({
        email: formData.email,
        password: formData.password,
        username: formData.username || undefined,
        full_name: formData.full_name || undefined,
      })
      router.push(callbackUrl)
      router.refresh()
    } catch (error) {
      // Error handled in auth context
    } finally {
      setIsLoading(false)
    }
  }

  const handleOAuthRegister = async (provider: "google" | "github") => {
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
          <CardTitle className="text-2xl">Ro'yxatdan O'tish</CardTitle>
          <CardDescription>
            Hisob yarating va AI kod tahlilidan bemalol foydalaning
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* OAuth Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={() => handleOAuthRegister("google")}
              disabled={isLoading}
              className="gap-2"
            >
              <Chrome className="h-4 w-4" />
              Google
            </Button>
            <Button
              variant="outline"
              onClick={() => handleOAuthRegister("github")}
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
          
          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Ism"
                type="text"
                placeholder="Ismingiz"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                error={errors.full_name}
                disabled={isLoading}
                leftIcon={<User className="h-4 w-4 text-muted-foreground" />}
              />
              <Input
                label="Foydalanuvchi nomi"
                type="text"
                placeholder="username"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                error={errors.username}
                disabled={isLoading}
                leftIcon={<User className="h-4 w-4 text-muted-foreground" />}
              />
            </div>
            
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
              helperText="Kamida 8 ta belgi"
            />
            
            <Input
              label="Parolni tasdiqlash"
              type="password"
              placeholder="••••••••"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              error={errors.confirmPassword}
              disabled={isLoading}
              leftIcon={<Lock className="h-4 w-4 text-muted-foreground" />}
            />
            
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Daraja"
                value={formData.skill_level}
                onValueChange={(v) => setFormData({ ...formData, skill_level: v as any })}
                options={skillLevelOptions}
                placeholder="Daraja"
                disabled={isLoading}
              />
              <Select
                label="Til"
                value={formData.language}
                onValueChange={(v) => setFormData({ ...formData, language: v as any })}
                options={languageOptions}
                placeholder="Til"
                disabled={isLoading}
              />
            </div>
            
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <input type="checkbox" id="terms" required className="mt-1 rounded border-input" />
              <label htmlFor="terms">
                Men <Link href="/terms" className="text-primary hover:underline">Foydalanish shartlari</Link> va 
                <Link href="/privacy" className="text-primary hover:underline">Maxfiylik siyosati</Link> ga roziman
              </label>
            </div>
            
            <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
              Ro'yxatdan O'tish
            </Button>
          </form>
          
          <p className="text-center text-sm text-muted-foreground">
            Alla qachon hisobingiz bormi?{" "}
            <Link href="/login" className="text-primary hover:underline font-medium">
              Kirish
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}