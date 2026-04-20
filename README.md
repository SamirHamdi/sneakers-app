# SneakVault — Application de Gestion de Sneakers

## Stack technique
- **Frontend** : HTML5 + React (via CDN) + CSS custom
- **Backend** : PHP 8+ avec PDO
- **Base de données** : MySQL (sneakers.sql)

## Installation

### 1. Prérequis
- XAMPP / WAMP / MAMP (Apache + MySQL + PHP 8+)
- Navigateur moderne

### 2. Base de données
1. Ouvrir **phpMyAdmin**
2. Créer la base `sneakers` (ou importer directement)
3. Importer le fichier `sneakers.sql`

### 3. Déploiement
Copier le dossier `sneakers-app/` dans :
- XAMPP : `C:/xampp/htdocs/sneakers-app/`
- WAMP  : `C:/wamp64/www/sneakers-app/`

### 4. Configuration BDD
Éditer `config.php` si nécessaire :
```php
define('DB_HOST', '127.0.0.1');
define('DB_USER', 'root');
define('DB_PASS', '');       // votre mot de passe MySQL
define('DB_NAME', 'sneakers');
```

### 5. Accès
Ouvrir : `http://localhost/sneakers-app/`

---

## Fonctionnalités

| Fonctionnalité | Technologie |
|---|---|
| Affichage dynamique du catalogue | PHP (PDO) + React |
| Recherche temps réel | PHP + JavaScript (debounce) |
| Filtre par marque | React state |
| Filtre par prix max | React state + PHP |
| Ajout d'une chaussure + stock | HTML form + PHP INSERT |
| Détail stock par couleur/pointure | PHP JOIN + React modal |
| Édition du stock | PHP UPDATE via API REST |
| Suppression | PHP DELETE via API REST |
| Statistiques en temps réel | PHP agrégations SQL |

## Architecture des fichiers

```
sneakers-app/
├── index.html          ← Point d'entrée HTML
├── config.php          ← Config BDD + headers API
├── api/
│   └── sneakers.php    ← API REST (GET/POST/DELETE)
└── assets/
    ├── css/
    │   └── style.css   ← Design complet
    └── js/
        └── app.jsx     ← Application React
```

## API Endpoints

```
GET  api/sneakers.php                    → liste complète
GET  api/sneakers.php?action=search&q=  → recherche + filtres
GET  api/sneakers.php?action=stats       → statistiques
GET  api/sneakers.php?action=detail&id= → stock détaillé
GET  api/sneakers.php?action=marques     → liste marques
GET  api/sneakers.php?action=couleurs    → liste couleurs
GET  api/sneakers.php?action=pointures   → liste pointures
POST api/sneakers.php?action=add_chaussure   → ajout
POST api/sneakers.php?action=update_stock    → maj stock
DELETE api/sneakers.php?id=              → suppression
```
