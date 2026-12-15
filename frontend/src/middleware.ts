import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const path = req.nextUrl.pathname

    // Protect dashboard, review, projects, history, tutor
    const protectedPaths = ["/dashboard", "/review", "/projects", "/history", "/tutor"]
    const isProtected = protectedPaths.some(p => path.startsWith(p))

    if (isProtected && !token) {
      const callbackUrl = encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)
      return NextResponse.redirect(new URL(`/login?callbackUrl=${callbackUrl}`, req.url))
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname
        const protectedPaths = ["/dashboard", "/review", "/projects", "/history", "/tutor"]
        const isProtected = protectedPaths.some(p => path.startsWith(p))
        
        if (isProtected) {
          return !!token
        }
        return true
      },
    },
  }
)

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/review/:path*",
    "/projects/:path*",
    "/history/:path*",
    "/tutor/:path*",
  ],
}