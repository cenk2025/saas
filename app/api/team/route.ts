import { NextResponse } from "next/server"
import { z } from "zod"
import { sendInvite } from "@/lib/auth-emails"
import { seatsOf } from "@/lib/usage"
import { getWorkspace, supabaseAdmin } from "@/lib/workspace"
import { routing } from "@/src/i18n/navigation"

const schema = z.object({
    email: z.email().max(320),
    name: z.string().trim().min(1).max(200),
    role: z.enum(["EMPLOYEE", "MANAGER"]),
    locale: z.string().optional(),
})

/** Invite a colleague into the signed-in user's company (admins and managers). */
export async function POST(req: Request) {
    const workspace = await getWorkspace()
    if (!workspace?.company) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (workspace.user.role === "EMPLOYEE") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 })
    const { name, role } = parsed.data
    const email = parsed.data.email.trim().toLowerCase()

    const supabase = supabaseAdmin()
    const { count } = await supabase.from("users").select("id", { count: "exact", head: true }).eq("company_id", workspace.company.id)
    const seats = seatsOf(workspace.company)
    if ((count ?? 0) >= seats) return NextResponse.json({ error: "seats", seats }, { status: 403 })

    const { data: existing } = await supabase.from("users").select("id").eq("email", email).maybeSingle()
    if (existing) return NextResponse.json({ error: "exists" }, { status: 409 })

    const locale = routing.locales.find((l) => l === parsed.data.locale) ?? routing.defaultLocale
    const origin = process.env.NEXTAUTH_URL || new URL(req.url).origin

    let userId: string
    try {
        userId = await sendInvite({
            email,
            name,
            locale,
            origin,
            inviter: workspace.user.name || workspace.user.email,
            company: workspace.company.name,
        })
    } catch (error) {
        console.error("Invite failed:", error)
        const message = (error as Error).message ?? ""
        return NextResponse.json({ error: /already|registered|exists/i.test(message) ? "exists" : "failed" }, { status: /already|registered|exists/i.test(message) ? 409 : 500 })
    }

    const { error } = await supabase.from("users").insert({ id: userId, email, name, role, company_id: workspace.company.id })
    if (error) {
        console.error("Saving invited user failed:", error)
        await supabase.auth.admin.deleteUser(userId)
        return NextResponse.json({ error: "failed" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
}
