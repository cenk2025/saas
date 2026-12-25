import { NextResponse } from "next/server"
import { z } from "zod"
import { sendPasswordReset } from "@/lib/auth-emails"
import { routing } from "@/src/i18n/navigation"

const schema = z.object({ email: z.email(), locale: z.string().optional() })

export async function POST(req: Request) {
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: "Invalid email" }, { status: 400 })

    const locale = routing.locales.find((l) => l === parsed.data.locale) ?? routing.defaultLocale
    const origin = process.env.NEXTAUTH_URL || new URL(req.url).origin

    try {
        await sendPasswordReset({ email: parsed.data.email, locale, origin })
    } catch (error) {
        console.error("Password reset email failed:", error)
    }
    // Same answer whether or not the address has an account
    return NextResponse.json({ success: true })
}
