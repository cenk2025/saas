import { getTranslations } from "next-intl/server"
import { PageHeader } from "@/components/app/PageHeader"
import { planOf } from "@/lib/usage"
import { getWorkspace } from "@/lib/workspace"
import { BillingForm } from "./billing-form"

export default async function BillingPage() {
  const workspace = await getWorkspace()
  if (!workspace?.company) return null

  const t = await getTranslations("Plans")
  const planId = planOf(workspace.company)

  return (
    <div>
      <PageHeader title={t("billingTitle")} subtitle={t("billingSubtitle", { plan: t(`${planId}.name`) })} />
      <BillingForm currentId={planId} />
    </div>
  )
}
