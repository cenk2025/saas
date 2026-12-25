import { NextResponse } from "next/server"
import { getWorkspace, supabaseAdmin } from "@/lib/workspace"

/** Remove a colleague from the company and delete their account (company admins only). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const workspace = await getWorkspace()
    if (!workspace?.company) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (workspace.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    if (id === workspace.user.id) return NextResponse.json({ error: "Cannot remove yourself" }, { status: 400 })

    const supabase = supabaseAdmin()
    const { data: member } = await supabase.from("users").select("id").eq("id", id).eq("company_id", workspace.company.id).maybeSingle()
    if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 })

    const { error } = await supabase.from("users").delete().eq("id", id).eq("company_id", workspace.company.id)
    if (error) return NextResponse.json({ error: "Delete failed" }, { status: 500 })
    const { error: authError } = await supabase.auth.admin.deleteUser(id)
    if (authError) console.error("Deleting auth user failed:", authError.message)

    return NextResponse.json({ success: true })
}
