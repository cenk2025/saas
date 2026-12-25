import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { LegalPage } from "@/components/LegalPage"
import { legalTitle, readLegalDoc } from "@/lib/legal"
import { buildMetadata } from "@/lib/seo"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params
    const markdown = await readLegalDoc("privacy", locale)
    const title = legalTitle(markdown)
    return buildMetadata({ locale, title: `${title} | Voon Business`, description: title, path: "/privacy" })
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params
    setRequestLocale(locale)
    return <LegalPage markdown={await readLegalDoc("privacy", locale)} />
}
