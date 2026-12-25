import { Markdown } from "@/components/Markdown"

export function LegalPage({ markdown }: { markdown: string }) {
    return (
        <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
            <Markdown>{markdown}</Markdown>
        </article>
    )
}
