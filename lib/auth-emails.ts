import { getTranslations } from "next-intl/server"
import { emailLayout, escapeHtml, FROM_ADDRESS, getResend, TEAM_ADDRESS } from "@/lib/email"
import { supabaseAdmin } from "@/lib/workspace"

// Supabase's built-in mailer only delivers to the project's own team unless custom SMTP is set up,
// so invite and password-reset links are generated here and sent through Resend instead.

const button = (href: string, label: string) =>
    `<p style="margin:28px 0"><a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 26px;border-radius:999px;background:#e23d96;background-image:linear-gradient(100deg,#ffa970 0%,#f2409f 100%);color:#ffffff;font-weight:bold;text-decoration:none">${escapeHtml(label)}</a></p>`

async function send(to: string, subject: string, title: string, text: string, link: string, buttonLabel: string) {
    const resend = getResend()
    if (!resend) throw new Error("RESEND_API_KEY is not configured")
    const { error } = await resend.emails.send({
        from: FROM_ADDRESS,
        to,
        replyTo: TEAM_ADDRESS,
        subject,
        html: emailLayout(escapeHtml(title), `<p style="margin:0">${escapeHtml(text)}</p>${button(link, buttonLabel)}`),
        text: `${text}\n\n${link}`,
    })
    if (error) throw new Error(error.message)
}

/** Creates the Supabase Auth user and emails the invite link. Returns the new user's id. */
export async function sendInvite(opts: { email: string; name: string; locale: string; origin: string; inviter: string; company: string }) {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({
        type: "invite",
        email: opts.email,
        options: { data: { full_name: opts.name }, redirectTo: `${opts.origin}/${opts.locale}/reset-password` },
    })
    if (error || !data.user) throw error ?? new Error("No user")

    const t = await getTranslations({ locale: opts.locale, namespace: "Emails" })
    await send(
        opts.email,
        t("inviteSubject", { inviter: opts.inviter }),
        t("inviteTitle"),
        t("inviteText", { inviter: opts.inviter, company: opts.company }),
        data.properties.action_link,
        t("inviteButton")
    )
    return data.user.id
}

/** Emails a password-reset link. Unknown addresses are ignored silently. */
export async function sendPasswordReset(opts: { email: string; locale: string; origin: string }) {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({
        type: "recovery",
        email: opts.email,
        options: { redirectTo: `${opts.origin}/${opts.locale}/reset-password` },
    })
    if (error) {
        console.error("Password reset link failed:", error.message)
        return
    }
    const t = await getTranslations({ locale: opts.locale, namespace: "Emails" })
    await send(opts.email, t("resetSubject"), t("resetTitle"), t("resetText"), data.properties.action_link, t("resetButton"))
}
