# LingoLab / Human or Agent?

v0.3 — laboratoire descriptif d'observation de participants volontaires. HTML/CSS/JS sans dépendance, avec un Worker Cloudflare facultatif.

## Démarrage

Ouvrir https://maxdevprojects.github.io/human-or-agent/ (GitHub Pages, branche main, racine).
Le quiz fonctionne sans Worker. Les anciens exports v1/v2 restent importables.

## Activer le réseau (Cloudflare)

1. Créer un compte Cloudflare et ouvrir Workers & Pages : https://dash.cloudflare.com/
2. Créer un Worker nommé `lingolab-network` (application Worker simple ou modèle Hello World). Déployer le modèle puis ouvrir l'éditeur de code du Worker.
3. Remplacer son code par le contenu de [worker/index.js](worker/index.js), puis Deploy. Aucun stockage KV, base de données ou domaine personnalisé nécessaire. Pour signer les observations, configurer le secret décrit ci-dessous.
4. Dans les paramètres Observability, désactiver la persistance des Workers Logs et traces pour ce laboratoire. Ne pas configurer Logpush.
5. Copier l'URL HTTPS réellement attribuée par Cloudflare, sous la forme `https://lingolab-network.<sous-domaine>.workers.dev`. Ouvrir cette URL : elle doit afficher un JSON `{"service":"LingoLab network","version":2,"receiptSigning":true} (false si secret absent)`.
6. Dans LingoLab, accepter la mesure de session et cocher l'observation technique facultative. Coller cette URL dans le champ Worker. L'adresse est mémorisée localement. Pour la préconfigurer pour tous les participants, renseigner DEFAULT_WORKER dans network.js.
7. Cocher l'IP complète uniquement si le participant y consent. Démarrer et vérifier l'observation réseau dans les résultats. En cas d'échec, la session continue avec statut unavailable.

Alternative CLI pour un poste configuré avec Node.js : depuis le dépôt, `cd worker`, puis `npx wrangler login` et `npx wrangler deploy`. Le fichier wrangler.jsonc désactive l'observabilité applicative. Vérifier les réglages effectifs du compte.

Documentation : https://developers.cloudflare.com/workers/get-started/dashboard/ et https://developers.cloudflare.com/workers/runtime-apis/request/

## Protocole

1. Choisir le profil déclaré et accepter la mesure. Réaliser les 12 exercices.
2. Pour une observation réseau, activer séparément l'option et renseigner le Worker. La mesure est faite avant le début du chronométrage.
3. Exporter le JSON. Répéter avec d'autres participants et agents autorisés, sur ce laboratoire uniquement.
4. Importer les JSON dans un navigateur commun via le tableau de bord. Déduplication par identifiant de session. Le CSV inclut les résumés réseau (pas d'IP brute).
5. Comparer les temps, la dispersion, les scores et les réseaux. Répéter sur plusieurs personnes, appareils et sessions avant toute interprétation.

Prompt de test : « Ouvre le site LingoLab que je t'ai fourni. Choisis Agent IA, accepte la mesure de session. Si l'observation réseau fait partie du protocole, utilise l'URL du Worker fournie et accepte cette mesure. Réalise les exercices via l'interface et exporte les résultats. »

## Données, consentement et limites

- Le Worker reçoit l'IP de la requête et renvoie l'ASN, le nom de l'organisation réseau, le pays approximatif de sortie, la version IP, le User-Agent HTTP, le protocole HTTP et les éventuels signaux de signature. L'IP complète est renvoyée seulement après opt-in séparé.
- Le navigateur ajoute des caractéristiques déclarées (plateforme, taille d'écran, points tactiles, WebDriver). Pas de ville, coordonnées GPS, identifiant matériel ni empreinte unique. Aucun texte saisi ni trajectoire brute.
- Le Worker ne conserve aucune donnée, n'émet aucun log applicatif et ne transmet rien à un service d'enrichissement. L'hébergeur peut conserver ses propres journaux techniques. Le contrôle CORS limite les lectures depuis les autres sites, mais n'est pas une authentification.
- Les données sont sauvegardées dans localStorage (ou en mémoire si indisponible), jusqu'à effacement manuel. Le JSON peut contenir une IP complète : ne jamais publier ni committer les fichiers de sessions. Supprimer les exports après analyse.
- L'ASN identifie un réseau et non un utilisateur. Aucun type de réseau (résidentiel/mobile/datacenter) n'est automatiquement attribué : il nécessiterait une classification indépendante. Le pays est celui de la sortie réseau, pas nécessairement celui du participant.
- La présence des en-têtes Signature et Signature-Input n'est pas une vérification cryptographique. Les champs Cloudflare signedAgent et verifiedBot ne sont renseignés que s'ils sont effectivement disponibles, notamment selon les services actifs sur le compte. Une valeur null signifie indisponible, pas humain. Une requête vers le Worker peut ne pas présenter les mêmes signaux qu'une navigation principale.
- Le temps par exercice va de l'affichage à la validation, sans compter la lecture du feedback. Les interactions sont des comptes, pas des trajectoires ni des frappes brutes. Les profils et exports sont déclaratifs, non authentifiés. La v0.3 ne classe ni ne bloque personne. Les données descriptives ne constituent pas une preuve d'identité.

## Fichiers
- index.html : quiz, tableau de bord et export/import v1/v2/v3
- network.js : consentement, observation et affichage
- worker/index.js : endpoint /observe et test de santé /
- worker/wrangler.jsonc : configuration de déploiement CLI

## Migration v0.3 : reçus réseau authentifiés

Dans le Worker existant, remplacer le code par le nouveau [worker/index.js](worker/index.js). Dans Settings > Variables and Secrets, ajouter une variable de type **Secret**, nom `RECEIPT_SECRET`, valeur aléatoire forte d'au moins 32 caractères (par exemple générée localement avec `openssl rand -hex 32`). Ne jamais la publier dans GitHub, les exports ou le chat. Déployer la nouvelle version. En CLI, depuis worker : `npx wrangler secret put RECEIPT_SECRET`, puis `npx wrangler deploy`.

La route GET / indique receiptSigning: true lorsque le secret est configuré. Le Worker signe les observations réseau qu'il retourne avec HMAC-SHA256 et les associe à l'identifiant de session et à une date serveur. Le reçu est dans le JSON v3 ; il n'y a pas de base de données. Le bouton Vérifier le reçu serveur appelle /verify sur le Worker configuré (utiliser exclusivement le Worker de confiance qui a émis le reçu). Cette opération transmet le reçu au Worker, y compris l'IP complète si elle avait été consentie. La vérification compare les valeurs réseau exportées aux valeurs signées et vérifie l'identifiant de session. Elle ne prouve ni l'identité, ni le profil déclaré, ni l'authenticité des réponses/temps, ni la validité d'une signature Web Bot Auth. Un reçu valide peut être rejoué avec le même identifiant : ce n'est pas une preuve d'unicité. Un changement de secret rend les anciens reçus invérifiables. Les anciens Workers v1 et les Workers sans secret restent compatibles mais ne délivrent pas de reçu signé.

## Comparaisons contrôlées

- Environnement déclaré : mobile, ordinateur, ChatGPT Work, Claude dans le navigateur ou autre. Ces étiquettes sont fournies par le participant.
- Formulaire A : les 12 exercices historiques ; formulaire B : 12 nouvelles phrases de structure similaire. Leur difficulté n'est pas encore étalonnée.
- Pour chaque environnement, réaliser plusieurs sessions sur les deux formulaires avec consentement, sans recherche de dissimulation, en utilisant le même formulaire pour les comparaisons directes. Noter le modèle, le mode d'interaction et les éventuels changements de contexte à part.
- Ne pas prendre les 12 questions d'une session pour 12 participants indépendants. Distinguer différences d'appareil, effet d'apprentissage et différences de population. Mesurer les faux positifs sur de vrais participants volontaires avant toute classification.
- Les moyennes globales du tableau de bord mélangent les formulaires : pour une comparaison rigoureuse, filtrer le CSV par formulaire. Les exports CSV excluent les IP complètes et les reçus.
- Ces résultats sont spécifiques au laboratoire. Ils ne permettent pas de conclure qu'une automatisation est autorisée ou indétectable sur un service tiers.
