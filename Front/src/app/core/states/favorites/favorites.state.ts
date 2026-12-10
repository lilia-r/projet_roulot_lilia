import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { Pollution } from '../../../models/pollution.model';
import {
  AddFavorite,
  ClearFavorites,
  RemoveFavorite,
  ToggleFavorite,
} from './favorites.actions';

// Modèle d'état NGXS pour les signalements mis en favoris
export interface FavoritesStateModel {
  items: Pollution[];
}

const DEFAULT_FAVORITES_STATE: FavoritesStateModel = {
  items: [],
};

// Store NGXS persistant des favoris (sauvegardé automatiquement dans localStorage sous la clé "favorites")
@State<FavoritesStateModel>({
  name: 'favorites',
  defaults: DEFAULT_FAVORITES_STATE,
})
@Injectable()
export class FavoritesState {
  // Sélecteur mémorisé : retourne la liste complète des pollutions favorites
  @Selector()
  static items(state: FavoritesStateModel): Pollution[] {
    return state.items;
  }

  // Sélecteur mémorisé : retourne le nombre total de favoris (alimente le badge du Header en temps réel)
  @Selector()
  static countFavorites(state: FavoritesStateModel): number {
    return state.items.length;
  }

  // Sélecteur mémorisé : retourne un Set des IDs favoris pour vérifier en O(1) si une carte est épinglée
  @Selector()
  static favoriteIds(state: FavoritesStateModel): Set<string> {
    return new Set(
      state.items
        .filter((item) => item.id !== undefined && item.id !== null)
        .map((item) => String(item.id)),
    );
  }

  // Ajout immuable d'un favori (ignore si l'ID est déjà présent pour éviter les doublons)
  @Action(AddFavorite)
  addFavorite(ctx: StateContext<FavoritesStateModel>, action: AddFavorite): void {
    const state = ctx.getState();
    const targetId = action.pollution.id;
    const alreadyExists =
      targetId !== undefined &&
      state.items.some((item) => String(item.id) === String(targetId));

    if (alreadyExists) {
      return;
    }

    ctx.patchState({
      items: [...state.items, action.pollution],
    });
  }

  // Retrait immuable d'un favori par son ID via .filter()
  @Action(RemoveFavorite)
  removeFavorite(ctx: StateContext<FavoritesStateModel>, action: RemoveFavorite): void {
    const state = ctx.getState();
    ctx.patchState({
      items: state.items.filter((item) => String(item.id) !== String(action.pollutionId)),
    });
  }

  // Purge complète de tous les favoris
  @Action(ClearFavorites)
  clearFavorites(ctx: StateContext<FavoritesStateModel>): void {
    ctx.setState({ items: [] });
  }

  // Bascule (toggle) immuable : retire si déjà présent, ajoute sinon
  @Action(ToggleFavorite)
  toggleFavorite(ctx: StateContext<FavoritesStateModel>, action: ToggleFavorite): void {
    const state = ctx.getState();
    const targetId = action.pollution.id;
    const exists =
      targetId !== undefined &&
      state.items.some((item) => String(item.id) === String(targetId));

    ctx.patchState({
      items: exists
        ? state.items.filter((item) => String(item.id) !== String(targetId))
        : [...state.items, action.pollution],
    });
  }
}
