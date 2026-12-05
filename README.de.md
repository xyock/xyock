# XYOCK — Mit KI lernen, gestalten und wachsen

<div align="center">

**Ein KI-Arbeitsbereich für Programmierung und Lernen**

<a href="https://xyock.github.io/xyock/">
  <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="Offizielles xyock-Badge" width="260">
</a>

[![Live-Demo](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![GitHub](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)

[XYOCK öffnen](https://xyock.github.io/xyock/) · [Hilfe](https://xyock.github.io/xyock/help.html)

</div>

---

## Überblick

XYOCK ist ein browserbasierter KI-Chatdienst, der beim Programmieren, beim Lernen technischer Themen und beim Entwickeln von Ideen hilft. Die Anwendung bietet eine schlichte dunkle Oberfläche und berücksichtigt den Gesprächskontext.

## Hauptfunktionen

- **KI-Chat** — Stelle Fragen, erkunde Ideen und erhalte Hilfe beim Programmieren.
- **Code-Unterstützung** — Fordere Code und Erklärungen in verschiedenen Programmiersprachen an.
- **Gesprächskontext** — Setze Unterhaltungen unter Berücksichtigung vorheriger Nachrichten fort.
- **Einstellungen merken** — Speichere persönliche Einstellungen im Browser und verwende sie bei späteren Anfragen.
- **Geheimer Chat** — Bietet eine separate Sitzung außerhalb des normalen Gesprächsverlaufs.
- **Gesprächsverlauf** — Speichere und öffne Unterhaltungen erneut, abhängig von Authentifizierung und Backend-Konfiguration.
- **GitHub-Tools** — Unterstützen Arbeitsabläufe rund um Repositories.
- **Modellauswahl** — Wähle aus den im Dienst konfigurierten KI-Modellen.

## Technologien

- HTML, CSS und JavaScript
- [Supabase](https://supabase.com/) — Backend-Dienste und Edge Functions
- [Kilo AI](https://kilo.ai/) — Modell-Gateway
- [GitHub Pages](https://pages.github.com/) — Hosting des Frontends

## Lokale Entwicklung

Klone das Repository:

```bash
git clone https://github.com/xyock/xyock.git
cd xyock
```

Du kannst `xyock.html` im Browser öffnen oder das Frontend über einen lokalen statischen Webserver ausführen.

### Lokaler Code-Editor und Runner für macOS

Das Repository enthält einen auf Piston basierenden Code-Runner. Installiere Docker Desktop und Python 3 und führe anschließend im Repository-Ordner Folgendes aus:

```bash
chmod +x start-xyock.command
./start-xyock.command
```

Nach dem Start erreichst du den lokalen Editor unter `http://127.0.0.1:8000/`. Führe keinen Code aus, dem du nicht vertraust.

## Backend-Bereitstellung

Die Backend-Funktionen befinden sich unter `supabase/functions/`, die Datenbankmigrationen unter `supabase/migrations/`. Für eine Bereitstellung in einem anderen Projekt musst du Supabase und die Authentifizierung an deine Umgebung anpassen.

**Füge niemals private API-Schlüssel oder den Supabase-service-role-Schlüssel in den Frontend-Code ein.** Verwende serverseitige Geheimnisse und geeignete Row-Level-Security-Richtlinien.

## Datenschutz und Sicherheit

- Gespeicherte Einstellungen liegen im `localStorage` des aktuellen Browsers und werden nicht automatisch auf andere Geräte synchronisiert.
- Der geheime Chat ist nicht Ende-zu-Ende-verschlüsselt. Gib dort keine Passwörter, Finanzdaten oder andere vertrauliche Informationen ein.
- Der Gesprächsverlauf hängt von der konfigurierten Authentifizierung und den Datenbankrichtlinien ab.
- Überprüfe und teste von KI generierten Code, bevor du ihn verwendest.

## Projektstatus

XYOCK wird weiterhin entwickelt. Einige Integrationen und Kontofunktionen können experimentell sein. Ihre Verfügbarkeit hängt von der Konfiguration und dem Entwicklungsstand des Projekts ab.

## Mitwirken

Fehlerberichte, Funktionsvorschläge und Pull Requests sind willkommen. Gib bei einem Fehler an, welches Verhalten erwartet wurde, was tatsächlich passiert ist, wie sich der Fehler reproduzieren lässt und welchen Browser sowie welches Betriebssystem du verwendest.

## Lizenz

Für dieses Repository ist derzeit keine Lizenz festgelegt. Bis eine Lizenz hinzugefügt wird, gelten die standardmäßigen Urheberrechtsregeln; eine Wiederverwendung ist nicht automatisch erlaubt.

---

<div align="center">

<details>
  <summary>🌐 Languages / Langue</summary>

  <p>
    <a href="./README.md">🇺🇸 English</a> ·
    <a href="./README.ko.md">🇰🇷 한국어</a> ·
    <a href="./README.ja.md">🇯🇵 日本語</a> ·
    <a href="./README.zh-CN.md">🇨🇳 简体中文</a>
  </p>
  <p>
    <a href="./README.es.md">🇪🇸 Español</a> ·
    <a href="./README.fr.md">🇫🇷 Français</a> ·
    <a href="./README.de.md">🇩🇪 Deutsch</a> ·
    <a href="./README.pt-BR.md">🇧🇷 Português (Brasil)</a>
  </p>
</details>

</div>
