# Eigenes Intake-Projekt statt Deploy in löhne

Personalfragebogen-Aufnahme läuft als separates Apps-Script-Projekt `personalfragebogen`, nicht im Deploy von `löhne`. Staging und Token-Öffentlichkeit bleiben vom Payroll-Code getrennt; Schreiben in `Mitarbeiter` nur über HR-Übernahme mit `SpreadsheetApp.openById`.

**Status:** accepted

**Considered Options:** Intake in `löhne` WebApp einbetten; Library-only. Eigenes Projekt gewählt wegen Public-Anyone-Deploy ohne Payroll-Oberfläche und klarer Systemgrenze.
