# ShopQA release review

## Summary

- Date: 2026-12-30
- Platform: Windows
- Node.js: 24.11.0
- Application: http://127.0.0.1:4175
- Database: SQLite seed reset before browser validation

## Execution

| Suite | Scope | Electron | Chrome | Firefox |
|---|---|---:|---:|---:|
| API | 56 Node integration cases | 56/56 passed | Not needed | Not needed |
| Cypress smoke | 3 UI cases | 3/3 passed | 3/3 passed | Browser unavailable |
| Cypress regression | 12 UI cases | 12/12 passed | 12/12 passed | Browser unavailable |
| Cypress API | 2 API cases | 2/2 passed | 2/2 passed | Browser unavailable |
| Accessibility | 3 axe/visible-control cases | 3/3 passed | 3/3 passed | Browser unavailable |
| Security | 8 Cypress controls | 8/8 passed after retest | 7/8 passed before fix | Browser unavailable |

## Findings

1. **SEC-06 — High:** Password recovery previously exposed `demoToken`; fixed by disabling reset and returning a neutral recovery response.
2. Firefox is not installed or supported in the current Cypress environment.
3. No accessibility violations were reported for catalog and login screens with WCAG 2.1 A/AA tags.

## Evidence

- API TAP: `evidence/node.tap`
- API HTML: `reports/api.html`
- Cypress HTML: `reports/browser/index.html`
- Cypress screenshots: `cypress/screenshots`
- Cypress videos: `cypress/videos`
- Functional test source: `cypress/e2e/regression.cy.js`
- Accessibility test source: `cypress/e2e/accessibility.cy.js`
- Security test source: `cypress/e2e/security.cy.js`

## Recommendation

Do not release to a public or production-like environment until SEC-06 is fixed and retested. A clean environment can still be used for local QA and portfolio demonstration.
