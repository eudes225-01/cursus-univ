# CURSUS 2D — Jeu de campus

Aventure étudiante 2D (vue de côté) : on déplace un personnage dans un campus, on entre dans les bâtiments, on étudie, on passe des examens. 4 filières, plusieurs matières, événements aléatoires, quiz par filière, 2 semestres.

## Structure du projet

```
cursus2d-site/
├── index.html          # page + structure HUD / overlays
├── css/
│   └── style.css        # tous les styles
└── js/
    ├── data.js          # filières, matières, banques de questions, avatars
    ├── engine.js        # canvas, rendu, personnages, caméra, déplacement
    └── game.js          # état, HUD, événements, quiz/examens, fin, entrées
```

Aucune étape de build : ce sont des fichiers statiques. Les trois scripts sont
chargés dans l'ordre (`data.js` → `engine.js` → `game.js`) et partagent la portée
globale — **ne pas changer l'ordre** des balises `<script>` dans `index.html`.

## Tester en local

Ouvrir simplement `index.html` dans un navigateur fonctionne.
Pour être au plus proche de l'hébergement, servir le dossier :

```bash
# Python
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Héberger

### GitHub Pages
1. Créer un dépôt, y pousser le contenu du dossier (index.html à la racine).
2. Settings → Pages → Branch `main` / dossier `/root` → Save.

### Vercel
1. Importer le dépôt (ou `vercel` en CLI à la racine du dossier).
2. Framework Preset : **Other** · Build Command : *(vide)* · Output Directory : `.`

### Netlify
Glisser-déposer le dossier sur https://app.netlify.com/drop
(ou connecter le dépôt — Publish directory : racine du projet).

## Notes
- Les polices viennent de Google Fonts ; en cas d'absence de réseau, des polices
  système prennent le relais (le jeu reste jouable).
- Commandes : `← →` / `A D` pour marcher · `↑ / Espace / E` pour entrer ·
  boutons tactiles sur mobile.
