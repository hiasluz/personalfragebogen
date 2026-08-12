# Security notes

## Threat model (short)

- Public Form runs as the deploying Google account (`executeAs: USER_DEPLOYING`) with Spreadsheet, Drive, and Gmail scopes.
- Access to a form instance is gated by a high-entropy Magic Link (hash + pepper in Script Properties). Treat links like passwords; do not forward them.
- HR actions require `Session.getActiveUser()` e-mail on `HR_ALLOWLIST`. Empty allowlist denies HR UI.

## Setup functions

`bootstrapIntake`, `setHrAllowlist` / `setHrAllowlistPublic` require a non-anonymous Google identity. With a non-empty allowlist, the caller must be listed. Anonymous `google.script.run` from the public web app is rejected.

`getHrAllowlistPublic` requires `assertHr_` (allowlist member only).

Prefer Editor or `clasp run` (Execution API `MYSELF`) for first-time allowlist setup; put the operator e-mail on the allowlist immediately.

## Operator checklist

- Never commit `.clasp.json` or live `docs/setup/go-live-deployments.md`.
- Ressourcen-IDs und URLs nur in **Script Properties** — `Config.js` im Repo enthält keine Secrets.
- Keep Intake and payroll Sheets/Drive folders private (not „anyone with the link“).
- Pin production web-app `deploymentId`s; avoid minting new `/exec` URLs casually.
- `XFrameOptionsMode.ALLOWALL` is used for embedding flexibility — be aware of clickjacking; restrict if you embed HR in untrusted hosts.
- `?view=hr` is only a routing fallback; authorization remains the allowlist.

## Reporting

For vulnerabilities in this reference project, contact the Luzernenhof HR / IT maintainers privately. Do not open public issues with live tokens, Sheet IDs, or personal data.
