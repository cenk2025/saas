"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Check, Loader2 } from "lucide-react"
import { useRouter } from "@/src/i18n/navigation"

const OPTIONS = ["", "pro", "business", "enterprise"] as const

/** Platform admin: give a company a plan by hand (pilots), or clear it back to Stripe / free. */
export function PlanSelect({ companyId, override }: { companyId: string; override: string | null }) {
    const t = useTranslations("Admin")
    const tp = useTranslations("Plans")
    const router = useRouter()
    const [value, setValue] = useState(override ?? "")
    const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")

    const save = async (next: string) => {
        setValue(next)
        setStatus("saving")
        const res = await fetch(`/api/admin/companies/${companyId}/plan`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ plan: next || null }),
        }).catch(() => null)
        setStatus(res?.ok ? "saved" : "error")
        if (res?.ok) router.refresh()
    }

    return (
        <div>
            <label htmlFor="plan" className="text-xs font-medium text-muted-foreground">{t("planOverride")}</label>
            <div className="mt-1 flex items-center gap-2">
                <select id="plan" value={value} onChange={(e) => save(e.target.value)} disabled={status === "saving"} className="input max-w-56">
                    {OPTIONS.map((option) => (
                        <option key={option} value={option}>{option ? tp(`${option}.name`) : t("planDefault")}</option>
                    ))}
                </select>
                {status === "saving" && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                {status === "saved" && <Check className="h-4 w-4 text-success" />}
            </div>
            {status === "error" && <p className="mt-1 text-xs text-destructive">{t("planFailed")}</p>}
            <p className="mt-1 text-xs text-muted-foreground">{t("planHint")}</p>
        </div>
    )
}
