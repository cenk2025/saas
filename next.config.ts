import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
    // The Turnstile site key is public (it is in the page HTML), so it is inlined into the client build.
    env: {
        TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY || '',
    },
    // NEXT_IMAGE_UNOPTIMIZED=1 for local dev on an exFAT drive: macOS writes "._" files into
    // every .next/cache/images entry there and the optimizer serves those instead of the image.
    images: {
        unoptimized: process.env.NEXT_IMAGE_UNOPTIMIZED === '1',
    },
    // The root must redirect permanently. The next-intl proxy answered it with a 307 (temporary)
    // redirect, so Google kept "/" as the canonical URL and reported /fi as a duplicate without a
    // user-selected canonical. Config redirects run before the proxy, so this one wins. Visitors
    // who want Swedish or English switch language on the Finnish page.
    // The legal pages read content/legal/*.md at request time, so ship those files with every function.
    outputFileTracingIncludes: {
        '/[locale]/privacy': ['./content/legal/*.md'],
        '/[locale]/terms': ['./content/legal/*.md'],
    },
    // Baseline security headers. The CSP only covers framing, plugins, <base> and form targets, so it
    // can't break scripts (Next's inline scripts, Cloudflare Turnstile's iframe inside our pages).
    async headers() {
        return [{
            source: '/:path*',
            headers: [
                { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
                { key: 'X-Frame-Options', value: 'DENY' },
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
            ],
        }];
    },
    async redirects() {
        return [{ source: '/', destination: '/fi', permanent: true }];
    },
};

export default withNextIntl(nextConfig);
