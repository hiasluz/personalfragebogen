# personalfragebogen

Magic-Link-Intake für neue Mitarbeitende und Praktikant:innen (Google Apps Script): öffentliches Formular per Token, HR-Dashboard mit Allowlist, optionale Übernahme in ein Mitarbeiter-/Lohn-Spreadsheet.

Referenz-Implementation: **Luzernenhof** (Branding im UI). Lizenz: [MIT](LICENSE).

## Wichtig für Forks und Deployer (Datenschutz)

**Wenn ihr dieses Projekt deployed oder forkt, seid ihr selbst Verantwortliche** im Sinne der DSGVO für alle personenbezogenen Daten, die über eure Instanz fließen.

- Art.-13-Texte, Checkbox und Kontakte an **eure Organisation** anpassen (nicht Luzernenhof-Annahmen übernehmen).
- Google Workspace **Auftragsverarbeitung / DPA** und Sheet-/Drive-ACLs selbst sicherstellen.
- Keine fremden Spreadsheet-, Drive- oder Deployment-IDs in Git committen — nur Script Properties in eurer Instanz.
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
2. `.clasp.json` aus `.clasp.json.example` anlegen und Script-ID eintragen.
3. **Script Properties** setzen (Projekt-Einstellungen → Skripteigenschaften) — siehe [go-live-deployments.example.md](docs/setup/go-live-deployments.example.md).
4. `clasp push`, dann **zwei** Web-App-Deployments (Public + HR). Production-`deploymentId` nur versionieren.
5. Im Editor oder per `clasp run`: `bootstrapIntake`, danach `setHrAllowlist` mit HR-Mails und Public-URL (falls noch nicht in Properties).

`Config.js` im Repo enthält **keine** Live-IDs — nur Getter auf Script Properties.

Siehe auch [docs/setup/go-live-deployments.example.md](docs/setup/go-live-deployments.example.md), [CONTEXT.md](CONTEXT.md), [SECURITY.md](SECURITY.md).

## Domain-Sprache

Siehe [CONTEXT.md](CONTEXT.md) (Einladung, Einladungsprofil, Staging-Antwort, Übernahme, Magic Link, Nachweis).
