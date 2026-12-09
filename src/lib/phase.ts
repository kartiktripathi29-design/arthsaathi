// Single source of truth for whether Phase-2 features are enabled.
//
// Phase-2 covers the planning/investment surface (Invest, DNA, Decide) plus bank-statement and
// demat/CAS ingestion. While Phase-2 is OFF, the Phase-2 *pages* redirect away client-side — but UI
// gating is not API gating, so the Phase-2 *API routes* must also refuse to run server-side. Both
// layers read THIS file. No feature env var: flip PHASE_2_ENABLED to turn Phase-2 on everywhere.
export const PHASE_2_ENABLED = false

// ── Staging rollout ───────────────────────────────────────────────────────────────────────────
// Features listed here are ON for Vercel *preview* deploys (every PR preview and the `staging`
// branch) and OFF on production (arthvo.com), so they can be tried before launch.
//
// Only browser-only features belong here: no API route, no DB write, no Anthropic call, no paid
// third party. API-backed Phase-2 features stay behind PHASE_2_ENABLED until the PRIVACY-GUARD.md
// re-check is done.
//
// The deploy type comes from Vercel's own VERCEL_ENV, inlined at build time by next.config.ts as
// NEXT_PUBLIC_DEPLOY_ENV. Anything other than exactly 'preview' (production, unset, local dev)
// counts as NOT staging, so a missing or misread value fails closed.
export type Phase2Feature = 'dna' | 'decide' | 'invest' | 'bankStatements' | 'cas'

export const PHASE_2_STAGING_FEATURES: readonly Phase2Feature[] = ['dna', 'decide']

export function isStagingDeploy(deployEnv: string | undefined = process.env.NEXT_PUBLIC_DEPLOY_ENV): boolean {
  return deployEnv === 'preview'
}

export function phase2FeatureEnabled(
  feature: Phase2Feature,
  deployEnv: string | undefined = process.env.NEXT_PUBLIC_DEPLOY_ENV,
): boolean {
  if (PHASE_2_ENABLED) return true
  return isStagingDeploy(deployEnv) && PHASE_2_STAGING_FEATURES.includes(feature)
}
