# Outil B+G — Diagnostic tracking Google Ads / GA4

## Nom public
**"Mon tracking Google Ads est-il fiable ?"**
Slug suggéré : `/outils/diagnostic-tracking`

## Résumé
Détecte si le tracking est défaillant — dans un sens ou dans l'autre — en croisant les conversions remontées avec les benchmarks sectoriels et en chiffrant l'impact financier de l'erreur.

## Cible principale
Profil 1 — E-commerce en croissance
Profil 4 — Marque DTC post-levée

## Douleur adressée
Un tracking défaillant ne génère pas d'alerte — il se tait. Deux cas se produisent sans que l'annonceur le sache :
- **Sur-comptage** : conversions gonflées (double comptage, balises dupliquées). ROAS trop beau → l'annonceur scale à perte.
- **Sous-comptage** : conversions manquantes (Consent Mode absent, balise mal configurée). ROAS trop mauvais → l'annonceur coupe des campagnes qui fonctionnaient.

## Accroche
> "Tes conversions Google Ads sont-elles fiables ? En 2 minutes, on détecte si ton tracking te ment."

## Comment ça marche

### Étape 1 — Détection de l'anomalie

**Inputs**
| Champ | Type | Exemple | Requis |
|---|---|---|---|
| Secteur | liste | E-commerce mode | Oui |
| Sessions mensuelles | nombre | 25 000 | Oui |
| Conversions remontées (Google Ads) | nombre | 180 | Oui |
| Type de conversion principale | liste | Achat / Formulaire / Appel / Inscription | Oui |

**Calcul**
```
taux_remontée = conversions / sessions × 100
écart_relatif = (taux_remontée - benchmark_médiane) / benchmark_médiane × 100
```

**Seuils de diagnostic :**
- `écart > +50%` → **Suspect sur-comptage** (le taux observé dépasse de 50% ou plus la médiane)
- `écart entre -30% et +50%` → **Cohérent** (dans la fourchette normale)
- `écart < -30%` → **Suspect sous-comptage** (le taux observé est inférieur de 30% ou plus à la médiane)

### Base de benchmarks — taux de conversion par secteur
Source principale : Littledata (e-com), WordStream (B2B), IRP Commerce. Fourchettes min/médiane/max.

| Secteur | Min | Médiane | Max |
|---|---|---|---|
| E-commerce mode | 0.9% | 1.8% | 4.0% |
| E-commerce beauté | 1.2% | 2.4% | 5.5% |
| E-commerce maison/déco | 0.8% | 1.5% | 3.5% |
| E-commerce alimentaire | 1.5% | 3.0% | 6.0% |
| E-commerce sport | 0.8% | 1.6% | 3.8% |
| SaaS (inscription essai) | 2.0% | 4.5% | 10.0% |
| Services B2B (formulaire) | 1.5% | 3.2% | 7.0% |
| Formation (inscription) | 1.0% | 2.5% | 6.0% |
| Retail généraliste | 1.0% | 2.0% | 4.5% |

> Ces valeurs doivent être vérifiées et mises à jour annuellement. Sources : [Littledata](https://www.littledata.io/benchmarks/), [WordStream Industry Benchmarks](https://www.wordstream.com/blog/ws/2016/02/29/google-adwords-industry-benchmarks), IRP Commerce.

### Étape 2 — Chiffrage de l'impact financier

**Inputs additionnels**
| Champ | Type | Exemple | Requis |
|---|---|---|---|
| Dépenses Google Ads mensuelles | € | 8 000 € | Oui |
| Panier moyen ou valeur d'une conversion | € | 95 € | Oui |

**Calcul scénario sur-comptage**
```
conversions_réelles_estimées = sessions × benchmark_médiane / 100
taux_doublon_estimé = (conversions_remontées - conversions_réelles_estimées) / conversions_remontées
vrai_CPA = dépenses / conversions_réelles_estimées
vrai_ROAS = (conversions_réelles_estimées × panier_moyen) / dépenses
```

**Calcul scénario sous-comptage**
```
conversions_réelles_estimées = sessions × benchmark_médiane / 100
conversions_manquantes = conversions_réelles_estimées - conversions_remontées
CA_non_mesuré = conversions_manquantes × panier_moyen
```

### Outputs
- **Verdict** (mis en avant, gros) : ✅ Cohérent / ⚠️ Suspect sur-comptage / ⚠️ Suspect sous-comptage
- Taux remontée vs benchmark : comparaison visuelle (barre)
- Chiffrage de l'écart :
  - Sur-comptage : "Ton CPA affiché est de X€. Il est probablement de Y€."
  - Sous-comptage : "Tu devrais avoir ~X conversions. GA4 en remonte Y. Z achats ne sont pas trackés, soit W€ de CA non mesuré."
- Causes probables (2-3 selon le cas) :
  - Sur-comptage : double balise GTM, conversion comptée plusieurs fois, tag hors page de confirmation
  - Sous-comptage : Consent Mode absent, balise sur une seule page, événement mal déclenché
- CTA : "Cet écart mérite un audit. On le fait gratuitement."

## UX & Copywriting

### Headline
> "Tes chiffres Google Ads — tu peux vraiment leur faire confiance ?"

### Sous-titre
> "En 2 minutes, on détecte si ton tracking sous-compte ou sur-compte tes conversions — et ce que ça te coûte réellement."

### Structure en 2 étapes (garder)
**Étape 1 — Diagnostic** : secteur / sessions / conversions / type → verdict immédiat
**Étape 2 — Impact financier** (débloquée après verdict) : dépenses / panier moyen → chiffrage en euros

### Labels & placeholders
- "Ton secteur" — liste déroulante avec icônes
- "Sessions mensuelles sur ton site" — tooltip : "Dans GA4 → Rapports → Vue d'ensemble → Sessions. C'est le nombre de visites ce mois." + option "Je ne sais pas"
- "Conversions remontées par Google Ads ce mois" — tooltip : "Dans Google Ads → Conversions → colonne 'Conv.'"
- "Type de conversion principale" — cards visuelles avec icône : 🛒 Achat / 📝 Formulaire / 📞 Appel / ✉️ Inscription
- Option "Je ne connais pas mes sessions" → estimation automatique basée sur conversions × benchmark inverse

### Aha moment
Le verdict en grand + la phrase choc. Ex : "Tu devrais avoir ~140 conversions. Google Ads en remonte 80. **60 achats ne sont pas trackés** — soit ~5 700€ de CA non mesuré ce mois."

### Règles UX
- Indicateur de progression étape 1 / étape 2 visible en haut
- Étape 2 se déverrouille automatiquement après le verdict — pas de clic nécessaire
- CTA texte : "Cet écart mérite un audit tracking. On le fait gratuitement."

## Edge cases
- Sessions = 0 → erreur "Renseigne le nombre de sessions pour calculer"
- Conversions > Sessions → erreur "Impossible : plus de conversions que de sessions"
- Taux remontée > 30% → sur-comptage probable, message d'avertissement renforcé
- Secteur non listé → option "Autre" avec benchmark générique (2%)

## Angle différenciant
Rend visible un problème invisible dans les deux directions, sans que l'utilisateur ait besoin de savoir qu'il a un problème. L'outil le détecte à sa place.

## Stack technique
- Vite + React
- CSS pur (pas de Tailwind — suivre la charte graphique Lutie)
- Calcul en temps réel via useState / useEffect
- Pas de backend, pas de routing (single component app)

## Design & UI
Respecter la charte graphique Lutie (`CHARTE_GRAPHIQUE_LUTIE.md`) :
- Verdict cohérent : fond `#fff8e5`, couleur `#fcb800`
- Verdict suspect : fond `#f2f1ff`, couleur `#a19aff`
- Barre de comparaison taux remontée vs benchmark : couleur `#fcb800` vs `#dee2e6`
- Progression 2 étapes : indicateur visuel step 1 / step 2

## CTA
Texte : "Cet écart mérite un audit tracking. On le fait gratuitement."
Destination : page de prise de contact / calendly Lutie

## Statut
- [ ] Maquette
- [ ] Développement
- [ ] Mise en ligne
