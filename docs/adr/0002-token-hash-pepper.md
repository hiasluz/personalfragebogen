# Token nur als SHA-256-Hash mit Pepper

Magic-Link-Token werden mit hoher Entropie erzeugt und nur als `SHA-256(token + pepper)` im Intake-Sheet gespeichert; Klartext nur in der Einladungsmail. Gültigkeit 14 Tage, wiederverwendbar bis Absenden, danach ungültig; HR kann erneuern oder widerrufen.

**Status:** accepted

**Consequences:** Sheet-Leak allein reicht nicht für Formularzugriff. Pepper liegt in Script Properties. Generische Fehlerseite ohne Status-Leak nach außen.
