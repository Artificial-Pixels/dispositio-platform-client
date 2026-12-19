# Changelog

Alle Änderungen an `@dispositio/platform-client`, aus Sicht der Werkzeuge, die es einbinden. Das Format folgt
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionsnummern folgen
[Semantic Versioning](https://semver.org/lang/de/): Eine Änderung, die ältere Werkzeuge bricht, bekommt eine neue Hauptversion.

## [Unreleased]

## [1.5.0] - 2026-12-19

### Hinzugefügt

- **Mitteilungen der Plattform:** `GET /internal/session` und `GET /api/me` tragen `notices` – kurze Mitteilungen der Verwaltung, die
  das Werkzeug als Fenster zeigt (`noticeSchema`: Titel, Klartext, höchstens ein Link nur mit `https`, Art `info`, `maintenance` oder
  `important`, Beginn). Neu ist `POST {apiPrefix}notices/<id>/seen`: meldet der Plattform, dass das Fenster geschlossen wurde, und
  verwirft die Sitzung im Zwischenspeicher, damit die Mitteilung nicht noch bis zu einer Minute lang kommt. Verträglich in beide
  Richtungen: Eine Plattform ohne Mitteilungen ergibt eine leere Liste, eine fehlerhafte Mitteilung fällt einzeln weg, eine unbekannte
  Art gilt als `info`. Wer `InternalSession` oder `ToolMe` selbst zusammensetzt (etwa in Tests), ergänzt `notices: []`.

## [1.4.0] - 2026-12-18

### Geändert

- **Name im Entwicklungsmodus:** Ohne Plattform (`allowDevMode`) heißt das Schreibprogramm in `products` jetzt wie auf der Plattform
  nur „Dispositio“ statt „Dispositio Novelist“. Der Schlüssel bleibt `novelist`.

## [1.3.0] - 2026-11-18

### Sicherheit

- **Prozentkodierte Pfade liefen am Schutz vorbei:** Der Router von Fastify dekodiert `/%61pi/…` zu `/api/…`; `platformAuth` prüfte
  aber die rohe Adresse – eine so geschriebene Anfrage erreichte die Route ohne Prüfung von Sitzung, Zugang, CSRF-Token und Origin.
  Routen, die die Sitzung selbst lesen (`userIdOf`), antworteten weiter mit 401; jede andere war offen. Maßgeblich ist jetzt die
  getroffene Route. Werkzeuge sollten auf diese Version aktualisieren.

## [1.2.0] - 2026-11-07

### Hinzugefügt

- **Eigene Einträge im Konto-Menü:** `AccountMenu` nimmt `items` (Name, Adresse, auf Wunsch `onSelect` für den Router des Werkzeugs);
  sie stehen unter Konto, Profil und Sicherheit – etwa „Einstellungen“ in Novelist. Ohne `items` bleibt das Menü, wie es ist.

## [1.1.0] - 2026-11-06

### Geändert

- **Konto-Menü nur mit den eigenen Werkzeugen:** Die Plattform nennt in `products` jetzt nur die Werkzeuge des Kontos (das fragende
  und die mit Zugang). Hat ein Konto nur dieses eine Werkzeug, zeigt `AccountMenu` den Abschnitt „Werkzeuge“ gar nicht; mit mehreren
  wechselt man dort direkt ins andere. Der Entwicklungsmodus nennt nur das eigene Werkzeug.

## [1.0.1] - 2026-11-04

### Sicherheit

- **Kein Entwicklungsmodus in Produktion:** `platformAuth` startet bei `NODE_ENV=production` nicht ohne `platformUrl` (sonst wäre
  jeder als Testnutzer mit vollem Zugang angemeldet). Ausdrücklich erlauben lässt er sich mit `allowDevMode: true`.

## [1.0.0] - 2026-11-04

### Hinzugefügt

- **Vertrag der internen Schnittstelle** (`@dispositio/platform-client/contract`): zod-Schemas für `GET /internal/session`
  (Nutzer ohne E-Mail-Adresse, CSRF-Token, Zugang je Werkzeug, Liste der Werkzeuge), den Zugang (`active`, `expired`, `none`), die
  Zusammenfassung eines Nutzers und `GET /api/me` eines Werkzeugs; Pfade und Header der internen Endpunkte; Adressen der Plattform
  (`platformLinks`: Konto, Profil, Anmelden und Abmelden mit Rückweg, kein Zugang).
- **Fastify-Plugin** (`/server`): `platformAuth` prüft für jede API-Route Sitzung und Zugang bei der Plattform (60 s
  Zwischenspeicher, Schlüssel ist der Hash des Cookies), CSRF-Token und Origin; standardmäßig verschlossen, Routen öffnen sich mit
  `config.platform` (`export`, `session`, `public`). Abgewiesene Anfragen nennen das Ziel der Weiterleitung. Dazu `GET /api/me`,
  `userIdOf(req)`, ein Entwicklungsmodus ohne Plattform (fester Testnutzer, Zugang einstellbar) und
  `registerPlatformInternalRoutes` für Löschen und Zusammenfassung (nur mit Token, nicht über den Proxy).
- **React-Bausteine** (`/react`): `fetchToolMe` und `usePlatformSession` (leiten ohne Anmeldung zur Plattform),
  `followPlatformRedirect` für die eigene API, `AccountMenu` (Konto, Profil, Sicherheit, Werkzeuge, Abmelden), `LockedNotice` für
  die Sperrseite, `PlatformAvatar`.
- **Stile:** `styles/tokens.css` (Farben und Schriften von Dispositio) und `styles/platform.css` (Bausteine).
