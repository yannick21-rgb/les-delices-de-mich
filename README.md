# Les Délices de Mich — site vitrine

Site en ligne : https://yannick21-rgb.github.io/les-delices-de-mich/

Site simple, rapide et animé pour présenter les chips et snacks de la boutique.
Aucun framework : HTML, CSS et JavaScript vanille. Le panier fonctionne dans le navigateur, et la commande est envoyée directement sur WhatsApp.

## Fichiers

- `index.html` — contenus, sections et photos des produits.
- `styles.css` — couleurs, mise en page responsive et animations.
- `script.js` — panier, filtres, menu mobile, commande WhatsApp.
- `assets/images/` — photos réelles des produits et de l’histoire, optimisées en WebP.
- `favicon.svg` — icône de l’onglet.
- `CREDITS.md` — sources, auteurs et licences des photos.

## Voir le site en local

Dans ce dossier :

```bash
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000` dans un navigateur.
(`file://` fonctionne aussi, mais un petit serveur est plus propre.)

## Personnaliser

### Numéro de WhatsApp

Dans `script.js`, modifiez :

```js
const WHATSAPP_NUMBER = '2290167046660';
```

Utilisez le numéro au format international sans `+`, sans espaces et sans `00` initial.
Par exemple, pour le numéro béninois `+229 01 67 04 66 60` : `2290167046660`.

Le même numéro apparaît dans `index.html` pour le bouton « Appeler » et le footer :

```html
href="tel:+2290167046660"
```

Veille aussi à ce que le texte affiché corresponde au même numéro.

### Adresse et horaires

Cherchez `Cotonou, Bénin` et `7h – 20h, tous les jours` dans `index.html`.

### Prix et poids

Les prix sont dans les cartes produits de `index.html` (par exemple `2 500`) et dans le tableau `PRODUCTS` de `script.js`, qui gère le total et le message WhatsApp. Il faut mettre les deux endroits à jour. Le seuil de livraison offerte (7 500 FCFA) est la constante `DELIVERY_THRESHOLD` dans `script.js`.

### Ajouter un produit

1. Dupliquez un bloc `<article class="product-card">` dans `index.html`.
2. Changez le nom, la description, le prix, le poids, le `data-category`, le `data-product` et le nom de la classe de couleur (par exemple `product-card__media--banane`).
3. Ajoutez le produit dans `PRODUCTS` dans `script.js` avec le même identifiant `data-product`.
4. Ajoutez une photo optimisée (WebP, environ 1200 px de large) dans `assets/images/`, référencez-la dans l'`<img>` de la carte produit et dans `PRODUCTS` avec le champ `image`.
5. Ajoutez une couleur si besoin dans `styles.css` (`.product-card__media--nouveau`).

Couleurs principales : violet (`#6D28D9` / `#5B21B6`), doré (`#FBBF24`), crème (`#FFF9F2`). Elles sont définies au début de `styles.css` dans `:root`.

## Déploiement

Le site est statique : il peut être hébergé sur GitHub Pages, Netlify, Vercel ou n'importe quel hébergeur web.

- GitHub Pages : envoyez le dossier sur un dépôt, puis activez Pages sur la branche et le dossier `/` (racine).
- Netlify : glissez le dossier sur app.netlify.com/drop.
- Pour un vrai domaine, ajoutez-le ensuite dans les réglages de l'hébergeur.

## À savoir

- Les coordonnées affichées sont le numéro `+229 01 67 04 66 60` (WhatsApp : `2290167046660`).
- Le panier est stocké localement dans le navigateur (`localStorage`). Il n'y a pas de base de données : la commande part par WhatsApp.
- Les visuels sont de vraies photos (Wikimedia Commons / Pexels), optimisées en WebP. Voir `CREDITS.md` pour les auteurs et les licences.