import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PHASE_2_ENABLED, PHASE_2_STAGING_FEATURES, isStagingDeploy, phase2FeatureEnabled } from './phase.ts'

test('Phase-2 stays off in production (flip this test when launching Phase-2)', () => {
  assert.equal(PHASE_2_ENABLED, false)
})

test('only exactly "preview" counts as staging (fails closed)', () => {
  assert.equal(isStagingDeploy('preview'), true)
  for (const v of ['production', 'development', '', undefined, 'Preview', 'staging']) {
    assert.equal(isStagingDeploy(v), false, `deployEnv=${v}`)
  }
})

test('DNA and Decide are on in preview, off in production and locally', () => {
  for (const f of ['dna', 'decide']) {
    assert.equal(phase2FeatureEnabled(f, 'preview'), true)
    assert.equal(phase2FeatureEnabled(f, 'production'), false)
    assert.equal(phase2FeatureEnabled(f, undefined), false)
  }
})

test('API-backed Phase-2 features are never staged', () => {
  for (const f of ['invest', 'bankStatements', 'cas']) {
    assert.equal(phase2FeatureEnabled(f, 'preview'), false)
    assert.equal(PHASE_2_STAGING_FEATURES.includes(f), false)
  }
})
