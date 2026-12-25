import { NextResponse } from "next/server"
import { z } from "zod"
import { requirePlatformAdmin } from "@/lib/admin"
import { supabaseAdmin } from "@/lib/workspace"

// null clears the override so the company falls back to Stripe or the free plan
const schema = z.object({ plan: z.enum(["pro", "business", "enterprise"]).nullable() })

/** Platform admins set a company's plan by hand, e.g. Business for a pilot customer. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const admin = await requirePlatformAdmin()
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    const { id } = await params
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: "Invalid plan" }, { status: 400 })

    const { error } = await supabaseAdmin().from("companies").update({ plan_override: parsed.data.plan }).eq("id", id)
    if (error) {
        console.error("Setting plan failed:", error)
        return NextResponse.json({ error: "Saving failed" }, { status: 500 })
    }
    console.log(`Admin ${admin} set plan of company ${id} to ${parsed.data.plan ?? "default"}`)
    return NextResponse.json({ success: true })
}
