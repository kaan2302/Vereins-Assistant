# Übungs-Animationen

Die Videos im Startpaket (`public/library`) sind eigene Animationen, erzeugt mit diesen Skripten.

```bash
pip install pillow
python3 render_all.py      # schreibt alle Videos + Vorschaubilder nach ./out
```

- `anatomy.py` – der animierte Spieler (Seitenansicht, Muskeln rot hervorgehoben)
- `library.py` – alle Übungen mit Bewegungsablauf, Dosierung und Coaching-Punkten
- neue Übung: Funktion in `library.py` schreiben und in `EXERCISES` eintragen,
  danach rendern, Dateien nach `public/library` kopieren und `src/lib/library-data.ts` ergänzen.
