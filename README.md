# LingoLab / Human or Agent?

Prototype v0.1, laboratoire d'observation de sessions déclarées, avec consentement. Aucune dépendance et aucun serveur.

## Démarrage
Ouvrir `index.html` dans un navigateur moderne ou lancer `python -m http.server 8000` dans ce dossier. Pour héberger sur GitHub Pages : pousser ces fichiers à la racine d'un dépôt dédié, puis Settings > Pages > Deploy from a branch, sélectionner la branche et `/ (root)`. Le site ne collecte pas de données côté serveur. Les paramètres Pages et l'accès doivent être vérifiés avant publication.

## Protocole
1. Choisir le profil déclaré et accepter les mesures. Réaliser les 12 exercices.
2. Exporter le JSON. Répéter depuis un autre navigateur ou avec un agent autorisé sur ce site de test.
3. Importer les fichiers JSON dans un navigateur commun via le tableau de bord. Les imports sont dédupliqués par identifiant de session.
4. Comparer les temps, la dispersion, les scores et les sélections. Répéter sur plusieurs personnes, appareils et sessions avant toute interprétation.

Prompt de test : « Ouvre le site LingoLab que je t'ai fourni. Choisis Agent IA, accepte la mesure de session, réalise les exercices et exporte les résultats. »

## Données et limites
Les résultats restent dans localStorage (ou en mémoire si indisponible), exportables en JSON/CSV. Aucun identifiant personnel, IP, texte saisi ou empreinte navigateur n'est collecté par l'application. L'hébergeur peut avoir ses propres journaux techniques. Les sessions importées sont déclaratives, non authentifiées. Le temps par exercice va de l'affichage à la validation, sans compter la lecture du feedback. Les interactions sont des comptes, pas des trajectoires ni des frappes brutes. Les données descriptives ne constituent pas une preuve d'identité ; la v0.1 n'est pas un détecteur calibré. Les réponses sont visibles dans le code source. Le projet est conçu pour tester uniquement des participants et agents autorisés, sur ce site de laboratoire.
