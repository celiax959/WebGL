# WebGL# Casse-brique

Un casse-brique en WebGL 2.

## But du jeu

Casser toutes les briques avec la balle, sans la laisser tomber en bas de l'écran.

## Commandes

| Touche | Action |
|---|---|
| ← → (ou Q / D) | Déplacer la raquette |
| Espace (ou ↑) | Lancer la balle |

## Règles

- Le mur compte 8 lignes de 14 briques.
- Chaque brique cassée rapporte 1 point.
- La balle rebondit sur les murs, sur la raquette et sur les briques.
- L'angle du rebond dépend de l'endroit où la balle touche la raquette : au centre elle remonte droit, sur les bords elle part en biais.
- Le joueur a 3 vies, affichées en haut à gauche. Une vie est perdue quand la balle tombe en bas.
- À 0 vie, la partie recommence. Quand toutes les briques sont cassées, un nouveau mur apparaît.

## Easter egg

Cliquer sur le prof en bas à droite.

## Lancer le jeu

Le code utilise des modules JavaScript (`import`) : il faut ouvrir la page avec un serveur local (WebStorm, Live Server de VS Code…), pas en double-cliquant sur le fichier HTML.