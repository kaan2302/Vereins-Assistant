# Vereins-Assistant

Web-App für Amateurvereine: Trainer laden Einwärm- und Athletikvideos hoch, bauen daraus Programme und weisen sie dem Team, Gruppen oder einzelnen Spielern zu. Spieler sehen unter **Heute** ihr Programm, schauen die Videos und haken die Übungen ab.

Die App lässt sich auf dem Handy wie eine normale App auf den Homescreen legen (PWA).

## Einrichtung (einmalig)

### 1. Datenbank anlegen (Supabase)
1. Supabase-Projekt öffnen → **SQL Editor** → **New query**.
2. Den ganzen Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und auf **Run** klicken.
   Das legt alle Tabellen, Zugriffsregeln und den Video-Speicher an.

### 2. Login einstellen (Supabase)
Die App nutzt E-Mail + Passwort. Damit beim Registrieren keine E-Mail nötig ist:
1. **Authentication → Sign In / Providers → Email**: «Confirm email» ausschalten und speichern.
2. **Authentication → URL Configuration**: Bei **Site URL** die Vercel-Adresse eintragen und unter
   **Redirect URLs** dieselbe Adresse mit `/**` am Ende hinzufügen (wird für «Passwort vergessen» gebraucht).

Ins Team kommt trotzdem nur, wer den Einladungscode des Trainers hat.

### 3. Online stellen (Vercel)
1. Auf vercel.com **Add New → Project** → dieses GitHub-Repo importieren.
2. Framework: **Vite** (wird erkannt). Nichts weiter einstellen, einfach **Deploy**.
   Die öffentliche Supabase-Adresse und der Publishable-Key stehen in `.env.production`.

## Erste Schritte in der App
1. Registrieren → **Team erstellen**.
2. Unter **Team** den Einladungscode kopieren und den Spielern schicken.
3. **Bibliothek → Startpaket**: 26 animierte Übungen und 6 fertige Programme (Warm-up, Prävention, Kraft, Speed, Regeneration, Comeback) mit einem Klick übernehmen. Eigene Videos (max. 50 MB) kannst du zusätzlich hochladen.
4. **Programme** → Programm anlegen und Übungen hinzufügen.
5. **Zuweisen** → Programm, Zielgruppe und Wochentage wählen.

## Entwicklung
```bash
npm install
cp .env.example .env   # Werte eintragen
npm run dev
```

## Technik
- React + Vite + TypeScript, installierbar als PWA
- Supabase: Login (E-Mail-Code), Postgres mit Zugriffsregeln (RLS), privater Video-Speicher
- Videos werden nur über zeitlich begrenzte Links an Mitglieder des eigenen Teams ausgeliefert

## Motivation
- Team-Rangliste (erledigte Übungen der letzten 30 Tage) für Spieler und Trainer
- Serie und Abzeichen für Spieler

## Noch nicht drin (nächste Schritte)
- Fitness-Tests (z.B. Sprint, Sprungkraft) mit Verlauf
- Push-Benachrichtigungen (Erinnerung vor dem Training)
- Spieltracking (Spielminuten) und die automatische Gruppe «60+ Min am Wochenende»
- Drag & Drop beim Sortieren (aktuell Pfeil-Knöpfe)
