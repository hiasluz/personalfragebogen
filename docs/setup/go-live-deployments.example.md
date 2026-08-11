# personalfragebogen — Deployments (Beispiel)

Script-ID: `YOUR_APPS_SCRIPT_ID` (nur lokal in `.clasp.json`)

| Rolle | deploymentId | Access | URL |
| --- | --- | --- | --- |
| Public Form | `YOUR_PUBLIC_DEPLOYMENT_ID` | Anyone (manifest) | `https://script.google.com/macros/s/YOUR_PUBLIC_DEPLOYMENT_ID/exec` |
| HR Dashboard | `YOUR_HR_DEPLOYMENT_ID` | Anyone + `HR_ALLOWLIST` | `https://script.google.com/macros/s/YOUR_HR_DEPLOYMENT_ID/exec` |

Spätere Deploys: nur Version erstellen und bestehende `deploymentId` pinnen (URL stabil halten).

## Script Properties

| Key | Zweck |
| --- | --- |
| `TOKEN_PEPPER` | via `bootstrapIntake` (Editor / clasp run) |
| `HR_ALLOWLIST` | Komma-getrennte HR-E-Mails |
| `PUBLIC_WEBAPP_URL` | Public-Form-URL für Magic Links |
| `HR_DASHBOARD_URL` | HR-Dashboard-URL für Deploy-Routing |

## Ressourcen (lokal in Config.js)

| Ressource | Config-Konstante |
| --- | --- |
| Intake Spreadsheet | `INTAKE_SPREADSHEET_ID` |
| Intake Drive Root | `INTAKE_DRIVE_ROOT_ID` |
| Lohn / Mitarbeiter Spreadsheet | `LOHN_SPREADSHEET_ID` |
| Lohn Drive Parent | `LOHN_DRIVE_PARENT_ID` |
| Reply-To / Default-Mail | `FORM_REPLY_TO_EMAIL` |
