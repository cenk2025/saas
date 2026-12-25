"use client"

import { useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Loader2, Trash2, UserPlus } from "lucide-react"
import { useRouter } from "@/src/i18n/navigation"

export interface TeamMember {
    id: string
    name: string | null
    email: string
    role: string
    pending: boolean
}

export function TeamSection({ members, currentUserId, canInvite, canRemove, seats }: {
    members: TeamMember[]
    currentUserId: string
    canInvite: boolean
    canRemove: boolean
    seats: number
}) {
    const t = useTranslations("Team")
    const tr = useTranslations("App.roles")
    const locale = useLocale()
    const router = useRouter()
    const [form, setForm] = useState({ name: "", email: "", role: "EMPLOYEE" })
    const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
    const [message, setMessage] = useState("")
    const [removing, setRemoving] = useState<string | null>(null)
    const full = members.length >= seats

    const invite = async (e: React.FormEvent) => {
        e.preventDefault()
        setStatus("sending")
        const res = await fetch("/api/team", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...form, locale }),
        }).catch(() => null)
        const data = await res?.json().catch(() => null)
        if (res?.ok) {
            setStatus("sent")
            setMessage(t("invited", { email: form.email }))
            setForm({ name: "", email: "", role: "EMPLOYEE" })
            router.refresh()
        } else {
            setStatus("error")
            setMessage(data?.error === "seats" ? t("seatsReached", { seats }) : data?.error === "exists" ? t("exists") : t("failed"))
        }
    }

    const remove = async (member: TeamMember) => {
        if (!confirm(t("removeConfirm", { name: member.name || member.email }))) return
        setRemoving(member.id)
        const res = await fetch(`/api/team/${member.id}`, { method: "DELETE" }).catch(() => null)
        setRemoving(null)
        if (res?.ok) router.refresh()
    }

    return (
        <section className="card mt-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{t("title")}</h2>
                <span className="text-sm text-muted-foreground">{t("seats", { count: members.length, seats })}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>

            <ul className="mt-5 divide-y divide-border">
                {members.map((member) => (
                    <li key={member.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                            <p className="truncate font-medium">
                                {member.name || member.email}
                                {member.id === currentUserId && <span className="ml-1 text-sm font-normal text-muted-foreground">({t("you")})</span>}
                            </p>
                            <p className="truncate text-sm text-muted-foreground">
                                {member.email} · {tr(member.role)}{member.pending && ` · ${t("pending")}`}
                            </p>
                        </div>
                        {canRemove && member.id !== currentUserId && (
                            <button type="button" onClick={() => remove(member)} disabled={removing === member.id} aria-label={t("remove")} title={t("remove")} className="btn-ghost hover:text-destructive">
                                {removing === member.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                            </button>
                        )}
                    </li>
                ))}
            </ul>

            {canInvite && (full ? (
                <p className="mt-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">{t("seatsReached", { seats })}</p>
            ) : (
                <form onSubmit={invite} className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
                    <div>
                        <label htmlFor="invite-name" className="label">{t("name")}</label>
                        <input id="invite-name" required maxLength={200} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
                    </div>
                    <div>
                        <label htmlFor="invite-email" className="label">{t("email")}</label>
                        <input id="invite-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" />
                    </div>
                    <div>
                        <label htmlFor="invite-role" className="label">{t("role")}</label>
                        <select id="invite-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input">
                            <option value="EMPLOYEE">{tr("EMPLOYEE")}</option>
                            <option value="MANAGER">{tr("MANAGER")}</option>
                        </select>
                    </div>
                    <button type="submit" disabled={status === "sending"} className="btn-primary">
                        {status === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                        {t("invite")}
                    </button>
                </form>
            ))}
            {message && (
                <p className={`mt-3 rounded-xl p-3 text-sm font-medium ${status === "sent" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>{message}</p>
            )}
        </section>
    )
}
