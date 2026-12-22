# Contrat Ma collection (V1)

Les agents d’implémentation consomment uniquement ce contrat. Ne pas modifier
`packages/shared` ni les migrations depuis un agent UI.

## Tables

- `collection_items` — exemplaires privés, RLS owner-only
- `collection_preferences` — `auto_add_purchases` défaut `true`

RPC : `collection_attach_listing(p_item_id, p_listing_id)`.

## API (cookie web + Bearer mobile)

Toutes les routes sous `/api/collection`. Auth obligatoire.

| Méthode | Route                                              | Rôle                                                                 |
| ------- | -------------------------------------------------- | -------------------------------------------------------------------- |
| GET     | `/api/collection`                                  | Liste paginée + totaux serveur                                       |
| POST    | `/api/collection`                                  | Ajout (fusion quantité si attributs identiques et même prix d’achat) |
| GET     | `/api/collection/summary`                          | Carte hub Profil                                                     |
| GET     | `/api/collection/history?period=30d\|90d\|1y\|all` | Courbe de valeur réelle                                              |
| GET     | `/api/collection/items/[id]`                       | Fiche exemplaire / groupe carte                                      |
| PATCH   | `/api/collection/items/[id]`                       | Édition ; quantité 0 = suppression                                   |
| DELETE  | `/api/collection/items/[id]`                       | Retrait                                                              |
| POST    | `/api/collection/items/[id]/restore`               | Undo                                                                 |
| GET     | `/api/collection/ownership?card_key=`              | Badge annonce / cote                                                 |
| GET     | `/api/collection/preferences`                      | Réglages                                                             |
| PATCH   | `/api/collection/preferences`                      | Réglages                                                             |
| GET     | `/api/collection/search?q=`                        | Recherche catalogue FR + cote                                        |
| GET     | `/api/cards/sets`                                  | Extensions FR groupées par série                                     |
| GET     | `/api/cards/sets/[setId]`                          | Checklist d’une extension                                            |

Réponses : voir `packages/shared/src/api-contracts/collection.ts`.

## Valorisation

`quoteCollectionUnit` dans `@deckdealr/shared`. Near Mint = 1,00. Gradée = valeur plancher. `custom_value` prioritaire. Sans cote : `unitValue = null`, exclu du total.

Variation d’en-tête : 7 jours. Graphique : 30 j / 3 mois / 1 an / Tout. Variation carte « / 30 j » : écart entre la valeur estimée actuelle et le dernier snapshot réel daté d’au moins 30 jours. Jamais de points simulés.

## UI

- Web : `/profile/collection`, `/profile/collection/[cardKey]?variant=`
- Mobile : `/profile/collection`, `/profile/collection/[cardKey]?variant=`
- Montants masqués : `localStorage` / AsyncStorage clé `deckdealr.collection.hideAmounts`
- Vente : `/sell?collection_item_id=&card_key=&variant=&condition=`
