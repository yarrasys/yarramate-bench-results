# Ad-hoc context

Connected neighbourhood of data#favorite

## The pieces

You are building "Favorites Service", an application component. Favorite/unfavorite an article. Owns the favorite relation (user x article) as its own store, kept separate from the article record so Articles Service always reads it rather than trusting a denormalized counter. It reads and writes "Favorite".

You are building "Favorite", a data object. A user x article relation recording that a user has favorited an article. Owned by Favorites Service; is the sole source of truth for favoritesCount and the caller's favorited flag.
