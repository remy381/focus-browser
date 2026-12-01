FOCUS – PERSONAL BROWSER 1.1
============================

Diese Version baut auf deinem hochgeladenen Focus-Prototyp auf. Das dunkle Design,
Favoriten, Domain-Filter, Fokus-Schalter und die PWA-Dateien bleiben erhalten.

SUCHMODI
--------
Normal: Websuche über Tavily.
Shopping: Websuche mit Produkt-/Händler-Fokus. Das ist zunächst keine strukturierte
Preisvergleichs-API. Preise und Verfügbarkeit werden deshalb nicht erfunden.
Research: wissenschaftliche Metadaten aus OpenAlex und Crossref.
Focus: Websuche plus optionaler Reader. Der Reader ruft den Artikeltext erst ab,
wenn du auf „Im Reader lesen“ klickst. Das kann zusätzliche Tavily-Credits verbrauchen.

VORAUSSETZUNGEN
---------------
- Node.js 20 oder neuer
- Ein kostenloser Tavily-Account und API-Key
- Ein GitHub-Konto für den einfachsten Render-Deploy
- Ein Render-Konto für kostenloses Hosting des Prototyps

LOKAL TESTEN (OPTIONAL)
-----------------------
1. ZIP entpacken.
2. Im Projektordner eine Kopie von .env.example als .env anlegen.
3. In .env den Tavily-Key hinter TAVILY_API_KEY eintragen.
4. Im Terminal im Projektordner ausführen:
      npm install
      npm start
5. Im Browser http://localhost:3000 öffnen.

ONLINE BEREITSTELLEN – OHNE CODE ZU ÄNDERN
-----------------------------------------
A. Tavily-Key holen
1. https://app.tavily.com/ öffnen und kostenlos registrieren.
2. Im Dashboard einen API-Key kopieren.
   Der Free-Tarif bietet laut Tavily 1.000 API-Credits pro Monat ohne Kreditkarte.
3. Den Key nicht in eine Website-Datei eintragen und nicht öffentlich teilen.

B. Projekt auf GitHub hochladen
1. ZIP auf deinem Computer entpacken.
2. https://github.com/ öffnen und ein neues Repository erstellen.
   Private oder Public ist möglich; Private ist für persönliche Projekte sinnvoll.
3. Im Repository „Add file“ → „Upload files“ auswählen.
4. Den Inhalt des Ordners focus-browser (nicht die ZIP-Datei selbst) hochladen.
   Auch den Ordner public, den Ordner services und den Ordner icons hochladen.
5. Änderungen mit „Commit changes“ speichern.

C. Auf Render veröffentlichen
1. https://render.com/ öffnen und anmelden.
2. „New“ → „Web Service“ auswählen.
3. GitHub verbinden und das Repository focus-browser auswählen.
4. Diese Einstellungen verwenden:
      Runtime: Node
      Build Command: npm install
      Start Command: npm start
      Plan: Free
5. Unter „Environment“ eine Variable hinzufügen:
      Key: TAVILY_API_KEY
      Value: DEIN_TAVILY_API_KEY
6. Optional kannst du OPENALEX_API_KEY hinzufügen. Ein kostenloser OpenAlex-Key
   ist nicht zwingend, erhöht aber das kostenlose tägliche Nutzungskontingent.
7. „Create Web Service“ starten und warten, bis Render „Live“ anzeigt.
8. Die von Render angezeigte Adresse öffnen.

D. Auf dem iPhone installieren
1. Die Render-Adresse in Safari öffnen.
2. Teilen → „Zum Home-Bildschirm“ auswählen.
3. Focus kann dann wie eine Web-App gestartet werden.

WICHTIGE GRENZEN DER KOSTENLOSEN VERSION
---------------------------------------
- Tavily Free: 1.000 API-Credits pro Monat. Normale Suche und Shopping benötigen
  üblicherweise einen Such-Credit; Reader-Extraktionen können weitere Credits kosten.
- Research fragt OpenAlex und Crossref ab; diese Datenquellen haben eigene Limits.
- Render Free kann nach 15 Minuten ohne Anfragen einschlafen. Der erste Aufruf danach
  kann ungefähr eine Minute benötigen.
- Render Free hat ein flüchtiges Dateisystem. Deshalb werden Favoriten und persönliche
  Einstellungen weiterhin lokal im Browser auf deinem jeweiligen Gerät gespeichert.
- Die Suchanfragen werden an Tavily bzw. bei Research an OpenAlex/Crossref übertragen.
- Shopping zeigt gefundene Produktseiten, aber keine verifizierten Live-Preise oder
  Lagerbestände. Dafür wäre später eine zusätzliche Produktdatenquelle nötig.
- Focus-Reader kann nicht jede Website extrahieren. Paywalls, Login-Seiten, Bot-Schutz
  und manche technischen Seiten können blockieren. Dann bitte die Originalquelle öffnen.

SICHERHEIT
----------
- TAVILY_API_KEY gehört nur in Render → Environment, niemals in public/app.js.
- Die Datei .env ist in .gitignore eingetragen und darf nicht hochgeladen werden.
- API-Anfragen sind serverseitig begrenzt und identische Suchanfragen werden kurzzeitig
  zwischengespeichert.

DATEIEN
-------
server.js              Express-Backend und API-Routen
services/webSearch.js  Tavily-Websuche
services/researchSearch.js OpenAlex + Crossref
services/reader.js    Artikel-Extraktion über Tavily
public/               Focus-Oberfläche und PWA
render.yaml            Render-Deploy-Konfiguration
.env.example           Vorlage für lokale Umgebungsvariablen
