# Vereins-Assistant

Web-App für Amateurvereine: Trainer laden Einwärm- und Athletikvideos hoch, bauen daraus Programme und weisen sie dem Team, Gruppen oder einzelnen Spielern zu. Spieler sehen unter **Heute** ihr Programm, schauen die Videos und haken die Übungen ab.

Die App lässt sich auf dem Handy wie eine normale App auf den Homescreen legen (PWA).

## Einrichtung (einmalig)

### 1. Datenbank anlegen (Supabase)
1. Supabase-Projekt öffnen → **SQL Editor** → **New query**.
2. Den ganzen Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und auf **Run** klicken.
   Das legt alle Tabellen, Zugriffsregeln und den Video-Speicher an.

### 2. Login per Code einstellen (Supabase)
1. **Authentication → Sign In / Providers → Email**: aktiviert lassen. «Confirm email» darf an bleiben.
2. **Authentication → Emails → Templates → Magic Link**: In den Text die Zeile
   `Dein Code: {{ .Token }}` einfügen und speichern.
   So bekommen Spieler einen 6-stelligen Code. Das ist wichtig, weil der Link in der E-Mail
   auf dem iPhone im Browser statt in der installierten App aufgeht.
3. **Authentication → URL Configuration**: Bei **Site URL** die Vercel-Adresse eintragen
   (z.B. `https://vereins-assistant.vercel.app`).

> Supabase verschickt in der Gratis-Stufe nur wenige Login-E-Mails pro Stunde. Für ein ganzes Team
> lohnt sich später ein eigener E-Mail-Versand (SMTP, z.B. Resend oder Brevo) unter
> **Authentication → Emails → SMTP Settings**.

### 3. Online stellen (Vercel)
1. Auf vercel.com **Add New → Project** → dieses GitHub-Repo importieren.
2. Framework: **Vite** (wird erkannt). Nichts weiter einstellen, einfach **Deploy**.
   Die öffentliche Supabase-Adresse und der Publishable-Key stehen in `.env.production`.

## Erste Schritte in der App
1. Als Trainer anmelden → **Team erstellen**.
2. Unter **Team** den Einladungscode kopieren und den Spielern schicken.
3. **Bibliothek** → Videos hochladen (max. 50 MB pro Video, kurz filmen reicht).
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

## Noch nicht drin (nächste Schritte)
- Push-Benachrichtigungen (Erinnerung vor dem Training)
- Spieltracking (Spielminuten) und die automatische Gruppe «60+ Min am Wochenende»
- Vorlagen-Pakete mit fertigen Übungen
- Drag & Drop beim Sortieren (aktuell Pfeil-Knöpfe)
