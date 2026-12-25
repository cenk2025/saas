import { readFile } from "node:fs/promises"
import path from "node:path"
import { routing } from "@/src/i18n/navigation"

export type LegalDoc = "privacy" | "terms"

/** Markdown of a legal page from content/legal/<doc>.<locale>.md. Edit those files to change the text. */
export async function readLegalDoc(doc: LegalDoc, locale: string): Promise<string> {
    const lang = routing.locales.find((l) => l === locale) ?? routing.defaultLocale
    return readFile(path.join(process.cwd(), "content", "legal", `${doc}.${lang}.md`), "utf8")
}

/** The document's first "# " heading, used as the page title. */
export const legalTitle = (markdown: string) => markdown.match(/^# (.+)$/m)?.[1] ?? ""
