import { NextResponse } from "next/server"
import { PLANS, PlanId } from "@/config/subscriptions"
import { isPlatformAdmin } from "@/lib/admin"
import { supabaseAdmin, WorkspaceCompany, WorkspaceUser } from "@/lib/workspace"

export type UsageKind = "tool" | "chat" | "analysis"

// Monthly limits of the free tier (calendar month, UTC). Paid plans and platform admins are unlimited.
export const FREE_LIMITS: Record<UsageKind, number> = { tool: 20, chat: 30, analysis: 5 }

const startOfMonth = () => {
    const now = new Date()
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()
}

/**
 * The company's plan: a platform admin's override (pilots) wins, then an active Stripe
 * subscription (one day of grace), otherwise free.
 */
export function planOf(company: WorkspaceCompany): PlanId {
    const override = PLANS.find((p) => p.id === company.plan_override)
    if (override) return override.id
    const end = company.stripe_current_period_end ? Date.parse(company.stripe_current_period_end) : 0
    if (company.stripe_price_id && end + 86_400_000 > Date.now()) {
        return PLANS.find((p) => p.stripePriceId && p.stripePriceId === company.stripe_price_id)?.id ?? "pro"
    }
    return "free"
}

export const hasPaidPlan = (company: WorkspaceCompany) => planOf(company) !== "free"

export const seatsOf = (company: WorkspaceCompany) => PLANS.find((p) => p.id === planOf(company))!.seats

/** How many runs of this kind the company has used this month, or null if usage isn't tracked yet. */
export async function monthlyUsage(companyId: string, kind: UsageKind): Promise<number | null> {
    const { count, error } = await supabaseAdmin()
        .from("ai_usage")
        .select("id", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("kind", kind)
        .gte("created_at", startOfMonth())
    if (error) {
        // Most likely the ai_usage table hasn't been created yet (supabase/ai_usage.sql)
        console.error("Usage count failed, limit not enforced:", error.message)
        return null
    }
    return count ?? 0
}

/**
 * Checks the free-tier limit and records one run. Returns a 429 response to send back when the
 * limit is reached, or null to go ahead. If usage tracking isn't set up it lets the request through.
 */
export async function consumeQuota(user: WorkspaceUser, company: WorkspaceCompany, kind: UsageKind): Promise<NextResponse | null> {
    const unlimited = isPlatformAdmin(user.email) || hasPaidPlan(company)

    if (!unlimited) {
        const used = await monthlyUsage(company.id, kind)
        if (used !== null && used >= FREE_LIMITS[kind]) {
            return NextResponse.json({ error: "limit", kind, limit: FREE_LIMITS[kind] }, { status: 429 })
        }
    }

    const { error } = await supabaseAdmin().from("ai_usage").insert({ company_id: company.id, user_id: user.id, kind })
    if (error) console.error("Recording usage failed:", error.message)
    return null
}
