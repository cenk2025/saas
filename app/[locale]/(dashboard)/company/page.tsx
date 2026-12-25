import { getTranslations } from "next-intl/server"
import { CompanyForm } from "@/components/app/CompanyForm"
import { PageHeader } from "@/components/app/PageHeader"
import { TeamMember, TeamSection } from "@/components/app/TeamSection"
import { seatsOf } from "@/lib/usage"
import { getWorkspace, supabaseAdmin } from "@/lib/workspace"

export default async function CompanyPage() {
    const workspace = await getWorkspace()
    if (!workspace?.company) return null
    const t = await getTranslations("Company")
    const { company, user } = workspace

    const supabase = supabaseAdmin()
    const { data: rows } = await supabase.from("users").select("id, name, email, role").eq("company_id", company.id).order("created_at")
    // An invited colleague who hasn't signed in yet is shown as pending
    const members: TeamMember[] = await Promise.all((rows ?? []).map(async (row) => {
        const { data } = await supabase.auth.admin.getUserById(row.id).catch(() => ({ data: { user: null } }))
        return { ...row, pending: data.user ? !data.user.last_sign_in_at : false }
    }))

    return (
        <div className="mx-auto max-w-3xl">
            <PageHeader title={t("title")} subtitle={t("subtitle")} />
            <CompanyForm
                readOnly={user.role === "EMPLOYEE"}
                initial={{
                    name: company.name,
                    country: company.country ?? "",
                    profile: {
                        industry: company.profile?.industry ?? "",
                        size: company.profile?.size ?? "",
                        location: company.profile?.location ?? "",
                        website: company.profile?.website ?? "",
                        description: company.profile?.description ?? "",
                        customers: company.profile?.customers ?? "",
                        goals: company.profile?.goals ?? "",
                    },
                }}
            />
            <TeamSection
                members={members}
                currentUserId={user.id}
                canInvite={user.role !== "EMPLOYEE"}
                canRemove={user.role === "ADMIN"}
                seats={seatsOf(company)}
            />
        </div>
    )
}
