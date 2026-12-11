import { defineMiddleware } from 'astro:middleware';

/**
 * Geo guard (3 Nov 2026, user rule): India-only traffic.
 * Refused outside India EXCEPT:
 *   - search-index crawlers (Google + Bing) - required for indexing
 *   - chat-retrieval agents (Claude-User, ChatGPT-User, OAI-SearchBot,
 *     Claude-SearchBot, Perplexity-User) - one fetch per human action
 * Training-only bots (GPTBot, ClaudeBot, CCBot...) are NOT allowed.
 * 11 Dec 2026: perplexitybot + google-extended added - robots.txt now allows
 *   them, and without this line the geo guard would 403 them outside India
 *   (the exact dead-code defect that hid Bingbot for 32 days).
 * Cached for a year so repeat offenders cost zero CPU.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const cf: any = (context.request as any).cf || {};
  const country = String(cf.country || '');
  const ua = context.request.headers.get('user-agent') || '';
  const isAllowedCrawler =
    // 22 Nov 2026 SKM audit: own automation was geo-refused from US runners.
    // ExamStatusAuditBot (self-audit) and IndexNow pinger got 403 on every request.
    // Allowlisted here only; the bot BLOCK list is untouched.
    /googlebot|google-inspectiontool|adsbot-google|mediapartners-google|apis-google|googleother|storebot-google|bingbot|msnbot|adidxbot|claude-user|claude-searchbot|chatgpt-user|oai-searchbot|perplexity-user|perplexitybot|google-extended|examstatusauditbot|digipincode-indexnow|google-site-verification/i.test(ua);

  if (country && country !== 'IN' && !isAllowedCrawler) {
    return new Response('Not available in your region', {
      status: 403,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'public, max-age=31536000, immutable',
        'x-robots-tag': 'noindex',
      },
    });
  }
  return next();
});
