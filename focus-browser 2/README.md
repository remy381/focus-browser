# Focus – Personal Browser 1.1

Diese Version baut auf dem hochgeladenen Focus-Prototyp auf. Das dunkle Design, Favoriten, Domain-Filter, Fokus-Schalter und die PWA-Dateien bleiben erhalten.

## Suchmodi

- **Normal:** Websuche über Tavily.
- **Shopping:** Produktsuche über Webangebote. Das ist zunächst keine strukturierte Preisvergleichs-API. Preise und Verfügbarkeit werden deshalb nicht erfunden.
- **Research:** Wissenschaftliche Metadaten aus OpenAlex und Crossref.
- **Focus:** Websuche plus optionaler Reader. Der Reader ruft den Artikeltext erst ab, wenn du auf „Im Reader lesen“ klickst. Das kann zusätzliche Tavily-Credits verbrauchen.

## Online bereitstellen

### 1. Tavily-Key erstellen

1. [Tavily](https://app.tavily.com/) öffnen und kostenlos registrieren.
2. Im Dashboard einen API-Key kopieren. Der kostenlose Tarif bietet laut Tavily 1.000 API-Credits pro Monat ohne Kreditkarte.
3. Den Key niemals in `public/app.js` eintragen oder öffentlich teilen.

### 2. Projekt auf GitHub hochladen

1. ZIP entpacken.
2. Auf [GitHub](https://github.com/) ein neues Repository erstellen (für ein persönliches Projekt am besten **Private**).
3. Im Repository **Add file → Upload files** auswählen.
4. Den Inhalt dieses Projektordners hochladen, nicht die ZIP-Datei selbst. `public`, `services` und `public/icons` müssen als Ordner erhalten bleiben.
5. Mit **Commit changes** speichern.

### 3. Auf Render veröffentlichen

1. [Render](https://render.com/) öffnen und anmelden.
2. **New → Web Service** auswählen und GitHub verbinden.
3. Das soeben erstellte Repository auswählen.
4. Einstellungen:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Plan: `Free`
5. Unter **Environment** diese Variable hinzufügen:
   - Key: `TAVILY_API_KEY`
   - Value: dein Tavily-API-Key
6. Optional `OPENALEX_API_KEY` ergänzen. Ein kostenloser OpenAlex-Key ist nicht zwingend, erhöht aber das tägliche kostenlose Nutzungskontingent.
7. **Create Web Service** starten. Wenn Render **Live** anzeigt, die bereitgestellte Adresse öffnen.

### 4. Auf dem iPhone installieren

Die Render-Adresse in Safari öffnen → Teilen → **Zum Home-Bildschirm**.

## Optional lokal testen

1. Node.js 20 oder neuer installieren.
2. `.env.example` kopieren und die Kopie `.env` nennen.
3. In `.env` den Tavily-Key bei `TAVILY_API_KEY` eintragen.
4. Im Projektordner Terminal öffnen und `npm install` sowie `npm start` ausführen.
5. `http://localhost:3000` öffnen.

## Grenzen der kostenlosen Version

- Tavily Free: 1.000 API-Credits pro Monat. Eine normale Basis-Suche benötigt üblicherweise einen Credit; Artikel-Extraktion kann zusätzliche Credits verbrauchen.
- OpenAlex und Crossref haben eigene Nutzungs- und Ratenlimits.
- Render Free kann nach 15 Minuten ohne Anfragen einschlafen. Der erste Aufruf danach kann ungefähr eine Minute benötigen.
- Render Free hat ein flüchtiges Dateisystem. Favoriten, blockierte Domains und Einstellungen werden daher lokal im Browser auf dem jeweiligen Gerät gespeichert.
- Suchanfragen werden an Tavily bzw. bei Research an OpenAlex/Crossref übertragen.
- Shopping findet Produktseiten und Händler, liefert aber noch keine verifizierten Live-Preise oder Lagerbestände. Dafür wäre später eine zusätzliche Produktdatenquelle nötig.
- Der Reader kann nicht jede Website extrahieren. Paywalls, Login-Seiten, Bot-Schutz und technische Seiten können blockieren. Dann die Originalquelle öffnen.

## Sicherheit und Dateien

- `TAVILY_API_KEY` gehört nur in die Hosting-Umgebungsvariablen, niemals in `public/app.js`.
- `.env` ist in `.gitignore` eingetragen.
- API-Anfragen sind serverseitig begrenzt und identische Suchanfragen werden kurzzeitig zwischengespeichert.

Wichtige Dateien: `server.js` (Backend), `services/` (Suchdienste und Reader), `public/` (Focus-Oberfläche und PWA), `render.yaml` (Render-Konfiguration), `.env.example` (lokale Konfigurationsvorlage).
