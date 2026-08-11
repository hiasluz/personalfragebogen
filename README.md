# personalfragebogen

Magic-Link-Intake für neue Mitarbeitende und Praktikant:innen (Google Apps Script): öffentliches Formular per Token, HR-Dashboard mit Allowlist, optionale Übernahme in ein Mitarbeiter-/Lohn-Spreadsheet.

Referenz-Implementation: **Luzernenhof** (Branding im UI). Lizenz: [MIT](LICENSE).

## Wichtig für Forks und Deployer (Datenschutz)

**Wenn ihr dieses Projekt deployed oder forkt, seid ihr selbst Verantwortliche** im Sinne der DSGVO für alle personenbezogenen Daten, die über eure Instanz fließen.

- Art.-13-Texte, Checkbox und Kontakte an **eure Organisation** anpassen (nicht Luzernenhof-Annahmen übernehmen).
- Google Workspace **Auftragsverarbeitung / DPA** und Sheet-/Drive-ACLs selbst sicherstellen.
- Keine fremden Spreadsheet-, Drive- oder Deployment-IDs committen.
- Staging-Löschung nach Übernahme (im Hinweistext oft zugesagt) in eurer Instanz umsetzen und betreiben.

Dieses Repository enthält **keine** Produktivdaten — nur Code und Beispiele.

## Architektur

Zwei Web-App-Deployments, ein Script-Projekt:

| Rolle | Zugang |
| --- | --- |
| Public Form (`?t=` Token) | Anyone anonymous + gültiger Magic Link |
| HR Dashboard | Anyone + `HR_ALLOWLIST` (Google-Konto) |

Token: Klartext nur in der Einladungsmail; im Sheet `SHA-256(token + pepper)`. Pepper in Script Properties.

## Setup

1. Apps-Script-Projekt anlegen oder clonen (`clasp`).
2. Config und clasp-Dateien anlegen:

```bash
cp Config.example.js Config.js
cp .clasp.json.example .clasp.json
cp docs/setup/go-live-deployments.example.md docs/setup/go-live-deployments.md
```

3. In `Config.js` Sheet-/Drive-IDs, `FORM_REPLY_TO_EMAIL` und nach dem Deploy die Web-App-URLs eintragen.
4. `clasp push`, dann **zwei** Web-App-Deployments (Public + HR). Bestehende Production-`deploymentId` später nur versionieren — URL nicht wechseln.
5. Im Editor oder per `clasp run` (Execution API): `bootstrapIntake`, danach `setHrAllowlist` mit euren HR-Mails und Public-URL.
6. Script Properties prüfen: `TOKEN_PEPPER`, `HR_ALLOWLIST`, `PUBLIC_WEBAPP_URL`, `HR_DASHBOARD_URL`.

Siehe auch [docs/setup/go-live-deployments.example.md](docs/setup/go-live-deployments.example.md), [CONTEXT.md](CONTEXT.md), [SECURITY.md](SECURITY.md).

## Domain-Sprache

Siehe [CONTEXT.md](CONTEXT.md) (Einladung, Einladungsprofil, Staging-Antwort, Übernahme, Magic Link, Nachweis).
