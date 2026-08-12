# personalfragebogen — Deployments (Beispiel)

Script-ID: `YOUR_APPS_SCRIPT_ID` (nur lokal in `.clasp.json`)

| Rolle | deploymentId | Access | URL |
| --- | --- | --- | --- |
| Public Form | `YOUR_PUBLIC_DEPLOYMENT_ID` | Anyone (manifest) | `https://script.google.com/macros/s/YOUR_PUBLIC_DEPLOYMENT_ID/exec` |
| HR Dashboard | `YOUR_HR_DEPLOYMENT_ID` | Anyone + `HR_ALLOWLIST` | `https://script.google.com/macros/s/YOUR_HR_DEPLOYMENT_ID/exec` |

Spätere Deploys: nur Version erstellen und bestehende `deploymentId` pinnen (URL stabil halten).

## Script Properties (Pflicht)

Alle Ressourcen-IDs und URLs nur hier — **nicht** in `Config.js` im Repo.

| Key | Zweck |
| --- | --- |
| `TOKEN_PEPPER` | via `bootstrapIntake` / erster Token |
| `HR_ALLOWLIST` | Komma-getrennte HR-E-Mails |
| `PUBLIC_WEBAPP_URL` | Public-Form-URL für Magic Links (`…/macros/s/…` oder Workspace `…/a/macros/{domain}/s/…`) |
| `HR_DASHBOARD_URL` | HR-Dashboard-URL (gleiches URL-Schema) |
| `INTAKE_SPREADSHEET_ID` | Intake Google Sheet |
| `INTAKE_DRIVE_ROOT_ID` | Drive-Root für Einladungs-Uploads |
| `LOHN_SPREADSHEET_ID` | Ziel-Spreadsheet Sheet „Mitarbeiter“ (Übernahme) |
| `LOHN_DRIVE_PARENT_ID` | Drive-Parent für Mitarbeiter-Akten |
| `FORM_REPLY_TO_EMAIL` | Reply-To / Default-Formular-E-Mail |
