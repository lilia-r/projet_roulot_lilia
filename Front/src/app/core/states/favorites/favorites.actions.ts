import { Pollution } from '../../../models/pollution.model';

// Ajoute une pollution aux favoris (sans doublon d'ID)
export class AddFavorite {
  static readonly type = '[Favorites] Add Favorite';

  constructor(public pollution: Pollution) {}
}

// Retire une pollution des favoris à partir de son identifiant
export class RemoveFavorite {
  static readonly type = '[Favorites] Remove Favorite';

  constructor(public pollutionId: number | string) {}
}

// Vide intégralement la liste des favoris
export class ClearFavorites {
  static readonly type = '[Favorites] Clear Favorites';
}

// Ajoute ou retire la pollution selon sa présence actuelle dans les favoris
export class ToggleFavorite {
  static readonly type = '[Favorites] Toggle Favorite';

  constructor(public pollution: Pollution) {}
}
