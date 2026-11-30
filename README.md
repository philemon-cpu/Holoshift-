# HoloShift

**HoloShift** transforme vos photos et vidéos en « hologrammes » à afficher sur un téléphone.
On pose ensuite une petite pyramide transparente au centre de l'écran (illusion du « fantôme de Pepper ») :
le sujet semble flotter en 3D au-dessus du téléphone.

## Ce que fait le site

1. **Importer** une photo ou une vidéo (galerie, appareil photo, ou vidéo filmée). Les vidéos de plus de 30 secondes
   peuvent être raccourcies (choix du début et de la fin). Deux exemples sont intégrés (« Essayer la démo »).
2. **Ajuster** :
   - **Détourage automatique** du sujet par intelligence artificielle, *directement sur le téléphone* :
     photos → modèle ISNet (tout sujet, haute qualité) ; vidéos → MediaPipe (rapide, personnes) ou ISNet image par image
     (haute qualité, plus lent). Une barre de progression s'affiche pendant les calculs.
   - **Fond uni** : détourage par couleur (noir, blanc, vert, bleu ou couleur au choix), instantané.
   - **Sans détourage** : l'image entière.
   - **Retouche** des photos au doigt (gomme / restaurer / annuler).
   - Réglages : taille, distance au centre, luminosité, contraste, lueur, découpe en croix, correction miroir.
   - Animation des photos : flottement, balancement ou rotation.
3. **Projeter** : plein écran, écran qui ne se met pas en veille, vidéo en boucle (son activable),
   interface qui se masque d'un appui. Sur iPhone, un petit tutoriel explique comment ajouter le site à l'écran d'accueil.
   Export en **image PNG** ou en **vidéo** (MP4 si le navigateur sait le faire, sinon WebM) et bouton **Partager**.

Autres pages : **guide de fabrication de la pyramide** avec patron imprimable (SVG à l'échelle réelle, calculé selon
la taille de l'écran), **mentions légales** et **confidentialité**. Le site est en **français et en anglais**
(détection automatique, bouton FR/EN en haut).

### Vie privée
Aucune photo ni vidéo ne quitte le téléphone : tout est calculé dans le navigateur. Pas de compte, pas de cookie,
pas de statistiques. Les modèles d'IA sont hébergés par le site lui-même (aucun appel à un service extérieur).

### Application installable (PWA)
Le site peut être ajouté à l'écran d'accueil et fonctionne hors ligne après la première visite
(le détourage IA hors ligne fonctionne après l'avoir utilisé une première fois en ligne).

## Comment demander des modifications plus tard

Vous n'avez pas besoin de savoir coder. Ouvrez une nouvelle conversation avec Claude Code et :

1. Donnez-lui le code du projet : téléchargez l'archive **Code source** (lien en bas de chaque page du site,
   ou `https://VOTRE-NOM.github.io/holoshift/holoshift-source.zip`) et joignez-la à la conversation,
   ou plus simplement indiquez à Claude votre projet GitHub `VOTRE-NOM/holoshift`.
2. Décrivez simplement ce que vous voulez, par exemple :
   - « Ajoute une animation de pulsation lumineuse pour les photos. »
   - « Change la couleur principale en vert néon. »
   - « Ajoute l'espagnol. »
3. Le code est aussi sur votre GitHub (projet `holoshift`) : Claude peut y travailler directement.
   Chaque modification envoyée sur la branche `main` met le site à jour automatiquement (même adresse).

## Pour les développeurs

- Stack : Vite + TypeScript, sans framework ; rendu WebGL (`src/renderer.ts`).
- Géométrie de la croix (positions, rotations, miroirs) : `src/layout.ts`, testée dans `tests/layout.test.ts`.
- Patron de pyramide : `src/pyramid.ts`.
- Commandes : `npm install`, `npm run dev` (développement), `npm test` (tests), `npm run build` (site dans `dist/`).
- `scripts/prepare-models.mjs` copie les modèles d'IA dans `public/ai/` ; `scripts/make-assets.mjs` régénère
  icônes et démos ; `scripts/e2e-check.mjs` vérifie tout le parcours dans un navigateur.
- Déploiement : GitHub Pages, automatique à chaque envoi sur `main` (`.github/workflows/deploy.yml`).

## Licence

AGPL-3.0-or-later (imposée par la bibliothèque de détourage `@imgly/background-removal`).
Le code source complet est téléchargeable depuis le site.
