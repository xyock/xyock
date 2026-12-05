# XYOCK — Apprendre, créer et progresser avec l’IA

<div align="center">

**Un espace de travail IA dédié à la programmation et à l’apprentissage**

<a href="https://xyock.github.io/xyock/">
  <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="Badge officiel xyock" width="260">
</a>

[![Démo en ligne](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![GitHub](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)

[Ouvrir XYOCK](https://xyock.github.io/xyock/) · [Aide](https://xyock.github.io/xyock/help.html)

</div>

---

## Présentation

XYOCK est un service de conversation avec une IA, accessible depuis un navigateur, conçu pour aider à programmer, apprendre des notions techniques et explorer des idées. Il propose une interface sombre et épurée ainsi qu’un contexte de conversation.

## Fonctionnalités principales

- **Chat IA** — Posez des questions, explorez des idées et obtenez de l’aide en programmation.
- **Aide au code** — Demandez du code et des explications dans plusieurs langages de programmation.
- **Contexte des conversations** — Poursuivez une discussion en tenant compte des messages précédents.
- **Mémorisation des préférences** — Enregistrez vos préférences dans le navigateur pour les réutiliser dans les demandes suivantes.
- **Chat secret** — Ouvre une session distincte de l’historique de conversation habituel.
- **Historique des conversations** — Enregistrez et rouvrez des conversations selon la configuration de l’authentification et du backend.
- **Outils GitHub** — Facilite les flux de travail liés aux dépôts.
- **Sélection de modèle** — Choisissez parmi les modèles d’IA configurés dans le service.

## Technologies

- HTML, CSS et JavaScript
- [Supabase](https://supabase.com/) — services backend et Edge Functions
- [Kilo AI](https://kilo.ai/) — passerelle de modèles
- [GitHub Pages](https://pages.github.com/) — hébergement du frontend

## Développement local

Clonez le dépôt :

```bash
git clone https://github.com/xyock/xyock.git
cd xyock
```

Vous pouvez ouvrir `xyock.html` dans un navigateur ou exécuter le frontend avec un serveur web statique local.

### Éditeur et exécuteur de code local pour macOS

Le dépôt comprend un exécuteur de code basé sur Piston. Installez Docker Desktop et Python 3, puis exécutez les commandes suivantes depuis le dossier du dépôt :

```bash
chmod +x start-xyock.command
./start-xyock.command
```

Une fois lancé, l’éditeur local est disponible à l’adresse `http://127.0.0.1:8000/`. N’exécutez pas de code auquel vous ne faites pas confiance.

## Déploiement du backend

Les fonctions backend se trouvent dans `supabase/functions/` et les migrations de base de données dans `supabase/migrations/`. Pour déployer sur un autre projet, configurez Supabase et l’authentification selon votre environnement.

**N’ajoutez jamais de clé API privée ni de clé service-role Supabase au code frontend.** Utilisez des secrets côté serveur et des politiques Row Level Security adaptées.

## Confidentialité et sécurité

- Les préférences enregistrées sont stockées dans le `localStorage` du navigateur actuel et ne sont pas automatiquement synchronisées avec d’autres appareils.
- Le Chat secret n’est pas chiffré de bout en bout. N’y saisissez pas de mots de passe, de données financières ni d’autres informations sensibles.
- L’historique dépend de l’authentification et des politiques de base de données configurées.
- Vérifiez et testez le code généré par l’IA avant de l’utiliser.

## État du projet

XYOCK est toujours en développement. Certaines intégrations et fonctionnalités de compte peuvent être expérimentales ; leur disponibilité dépend de la configuration et de l’avancement du projet.

## Contribuer

Les rapports de bugs, les suggestions de fonctionnalités et les Pull Requests sont les bienvenus. Pour signaler un problème, indiquez le comportement attendu, le comportement observé, les étapes de reproduction ainsi que le navigateur et le système d’exploitation utilisés.

## Licence

Aucune licence n’est actuellement spécifiée dans ce dépôt. Tant qu’une licence n’est pas ajoutée, les règles de droit d’auteur par défaut s’appliquent et la réutilisation n’est pas automatiquement autorisée.

---

<div align="center">

<details>
  <summary>🌐 Languages / Langue</summary>

  <p>
    <a href="./README.md">🇺🇸 English</a> ·
    <a href="./README.ko.md">🇰🇷 한국어</a> ·
    <a href="./README.ja.md">🇯🇵 日本語</a> ·
    <a href="./README.zh-CN.md">🇨🇳 简体中文</a>
  </p>
  <p>
    <a href="./README.es.md">🇪🇸 Español</a> ·
    <a href="./README.fr.md">🇫🇷 Français</a> ·
    <a href="./README.de.md">🇩🇪 Deutsch</a> ·
    <a href="./README.pt-BR.md">🇧🇷 Português (Brasil)</a>
  </p>
</details>

</div>
