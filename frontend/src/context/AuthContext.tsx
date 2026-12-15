"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from "react"
import { useSession, signIn, signOut } from "next-auth/react"
import { User, AuthTokens } from "@/types"
import { authApi } from "@/lib/api"
import toast from "react-hot-toast"

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: { email: string; password: string; username?: string; full_name?: string }) => Promise<void>
  logout: () => Promise<void>
  loginWithGoogle: () => Promise<void>
  loginWithGitHub: () => Promise<void>
  updateProfile: (data: Partial<User>) => Promise<void>
  changePassword: (current: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, status, update } = useSession()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      setUser(session.user as User)
    } else if (status === "unauthenticated") {
      setUser(null)
    }
    setIsLoading(false)
  }, [session, status])

  const login = async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password })
      const { access_token, user: userData } = response.data
      
      // Store token in session
      await signIn("credentials", {
        email,
        password,
        accessToken: access_token,
        user: userData,
        redirect: false,
      })
      
      setUser(userData)
      toast.success("Muvaffaqiyatli kirdingiz!")
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Kirishda xatolik")
      throw error
    }
  }

  const register = async (data: { email: string; password: string; username?: string; full_name?: string }) => {
    try {
      const response = await authApi.register(data)
      const { access_token, user: userData } = response.data
      
      await signIn("credentials", {
        email: data.email,
        password: data.password,
        accessToken: access_token,
        user: userData,
        redirect: false,
      })
      
      setUser(userData)
      toast.success("Ro'yxatdan muvaffaqiyatli o'tdingiz!")
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Ro'yxatdan o'tishda xatolik")
      throw error
    }
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch {}
    await signOut({ callbackUrl: "/" })
    setUser(null)
    toast.success("Chiqish amalga oshirildi")
  }

  const loginWithGoogle = async () => {
    try {
      const response = await authApi.googleAuth()
      window.location.href = response.data.auth_url
    } catch (error: any) {
      toast.error("Google bilan kirishda xatolik")
      throw error
    }
  }

  const loginWithGitHub = async () => {
    try {
      const response = await authApi.githubAuth()
      window.location.href = response.data.auth_url
    } catch (error: any) {
      toast.error("GitHub bilan kirishda xatolik")
      throw error
    }
  }

  const updateProfile = async (data: Partial<User>) => {
    try {
      const response = await authApi.updateMe(data)
      const updatedUser = response.data
      setUser(updatedUser)
      await update()
      toast.success("Profil yangilandi")
    } catch (error: any) {
      toast.error("Profilni yangilashda xatolik")
      throw error
    }
  }

  const changePassword = async (current: string, newPassword: string) => {
    try {
      await authApi.changePassword({ current_password: current, new_password: newPassword })
      toast.success("Parol o'zgartirildi")
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Parolni o'zgartirishda xatolik")
      throw error
    }
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, loginWithGoogle, loginWithGitHub, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}