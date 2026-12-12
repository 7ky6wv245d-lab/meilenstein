# Meilenstein

Bewegung & Fürsorge als Kunstform: Berlins Community für Laufen, Clean-ups und Schritte. Zweisprachig (DE/EN), mit Challenges, Karte, Urkunden, Gutscheinen, Community und Admin-Bereich.

**Stack:** Vite, React, TypeScript, Supabase (Postgres, Auth, Storage), gehostet auf Vercel.

## Ohne Konfiguration

Solange `public/config.js` leer ist, läuft die App im **Demo-Modus** (Daten nur im eigenen Browser). Gut zum Ausprobieren, nicht für den Livebetrieb.

## Live schalten

1. **Supabase-Projekt anlegen** (supabase.com, am besten Region Frankfurt).
2. Im Supabase **SQL Editor** den gesamten Inhalt von `supabase/schema.sql` einfügen und ausführen. Das legt Tabellen, Sicherheitsregeln, Funktionen, den Foto-Speicher und fünf Start-Challenges an. Das Skript kann gefahrlos mehrfach laufen.
3. **Authentication → URL Configuration:** *Site URL* auf die Vercel-Adresse setzen (z. B. `https://meilenstein.vercel.app`) und dieselbe Adresse unter *Redirect URLs* eintragen. Ohne das funktionieren Bestätigungs- und Passwort-Reset-Mails nicht.
4. **Project Settings → API:** *Project URL* und den *anon / publishable* Key in `public/config.js` eintragen. **Niemals den `service_role`-Key.**
5. Committen und pushen. Vercel baut automatisch neu.
6. **Admin werden:** Einmal in der App registrieren, dann im SQL Editor ausführen (E-Mail anpassen):
   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'DEINE@EMAIL.DE');
   ```
   Danach erscheint der Punkt *Admin* in der Navigation.
7. Optional: Im Admin unter *Gutscheine* Seedshirt-Codes anlegen. Sie werden automatisch an die ersten Urkunden vergeben.

## Vercel

*Add New → Project → Repository `meilenstein` importieren.* Framework: Vite (wird erkannt), Build `npm run build`, Output `dist`. Keine Umgebungsvariablen nötig.

## Entwicklung

```bash
npm install
npm run dev        # lokal
npm run typecheck
npm run build
```

## Hinweise

- Optionaler Workflow `.github/workflows/keepalive.yml` hält ein kostenloses Supabase-Projekt wach. Er braucht die Repository-Secrets `SUPABASE_URL` und `SUPABASE_KEY`.
- Google-Login: in Supabase unter Authentication → Providers aktivieren, dann `google: true` in `public/config.js` setzen.
- Vercel Hobby ist für nicht kommerzielle Nutzung gedacht.
