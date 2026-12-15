import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import GoogleProvider from "next-auth/providers/google"
import GitHubProvider from "next-auth/providers/github"
import { api } from "@/lib/api"

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email va parol majburiy")
        }

        try {
          const response = await api.post("/auth/login", {
            email: credentials.email,
            password: credentials.password,
          })
          
          const { access_token, user } = response.data
          
          return {
            id: user.id.toString(),
            email: user.email,
            name: user.full_name || user.username || user.email,
            image: user.avatar_url,
            accessToken: access_token,
            userData: user,
          }
        } catch (error: any) {
          throw new Error(error.response?.data?.detail || "Kirishda xatolik")
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    GitHubProvider({
      clientId: process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.accessToken = (user as any).accessToken
        token.userData = (user as any).userData
      }
      if (account) {
        token.accessToken = account.access_token
        token.provider = account.provider
      }
      return token
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string
      session.user = {
        ...session.user,
        id: parseInt(token.sub || "0"),
        ...token.userData,
      } as any
      return session
    },
    async signIn({ user, account }) {
      if (account?.provider === "google" || account?.provider === "github") {
        try {
          const response = await api.post(`/auth/callback/${account.provider}`, {
            code: account.authorization_code || "",
          })
          
          const { access_token, user: userData } = response.data
          
          // Store token in account for session callback
          ;(account as any).access_token = access_token
          ;(user as any).userData = userData
          ;(user as any).accessToken = access_token
        } catch (error) {
          console.error("OAuth callback failed:", error)
          return false
        }
      }
      return true
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours
  },
  secret: process.env.NEXTAUTH_SECRET,
}