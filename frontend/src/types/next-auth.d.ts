import type { DefaultSession } from "next-auth"
import type { User as AppUser } from "./index"

declare module "next-auth" {
  interface Session {
    accessToken?: string
    user: DefaultSession["user"] & Partial<AppUser>
  }

  interface User {
    accessToken?: string
    userData?: AppUser
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string
    userData?: AppUser
    provider?: string
  }
}
