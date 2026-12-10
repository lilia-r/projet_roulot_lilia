import { TestBed } from '@angular/core/testing';
import { provideStore, Store } from '@ngxs/store';
import { FavoritesState } from './favorites.state';
import {
  AddFavorite,
  ClearFavorites,
  RemoveFavorite,
  ToggleFavorite,
} from './favorites.actions';
import { Pollution } from '../../../models/pollution.model';

describe('FavoritesState', () => {
  let store: Store;

  const pollutionA: Pollution = {
    id: 1,
    titre: 'Décharge sauvage',
    type: 'Déchets',
    lieu: 'Strasbourg',
    level: 45,
    dateObservation: '2026-12-01',
    description: 'Dépôt illégal en bord de route.',
  };

  const pollutionB: Pollution = {
    id: 2,
    titre: 'Fuite industrielle',
    type: 'Chimique',
    lieu: 'Mulhouse',
    level: 95,
    dateObservation: '2026-12-02',
    description: 'Rejet suspect détecté.',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideStore([FavoritesState])],
    });
    store = TestBed.inject(Store);
  });

  it('devrait initialiser le state avec une liste vide et un compteur à 0', () => {
    expect(store.selectSnapshot(FavoritesState.items)).toEqual([]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
    expect(store.selectSnapshot(FavoritesState.favoriteIds).size).toBe(0);
  });

  it('devrait ajouter un favori de manière immuable avec AddFavorite', () => {
    const initialRef = store.selectSnapshot(FavoritesState.items);

    store.dispatch(new AddFavorite(pollutionA));

    const updatedItems = store.selectSnapshot(FavoritesState.items);
    expect(updatedItems).toEqual([pollutionA]);
    expect(updatedItems).not.toBe(initialRef);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
    expect(store.selectSnapshot(FavoritesState.favoriteIds).has('1')).toBe(true);
  });

  it("ne devrait pas ajouter de doublon d'ID (même entre number et string)", () => {
    store.dispatch(new AddFavorite(pollutionA));
    store.dispatch(new AddFavorite({ ...pollutionA, id: '1' }));

    expect(store.selectSnapshot(FavoritesState.items).length).toBe(1);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
  });

  it('devrait retirer uniquement le favori ciblé avec RemoveFavorite', () => {
    store.dispatch([new AddFavorite(pollutionA), new AddFavorite(pollutionB)]);

    store.dispatch(new RemoveFavorite(1));

    const items = store.selectSnapshot(FavoritesState.items);
    expect(items).toEqual([pollutionB]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
    expect(store.selectSnapshot(FavoritesState.favoriteIds).has('1')).toBe(false);
    expect(store.selectSnapshot(FavoritesState.favoriteIds).has('2')).toBe(true);
  });

  it("devrait basculer la présence d'un favori avec ToggleFavorite", () => {
    // 1er toggle -> ajout
    store.dispatch(new ToggleFavorite(pollutionA));
    expect(store.selectSnapshot(FavoritesState.items)).toEqual([pollutionA]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);

    // 2e toggle -> retrait
    store.dispatch(new ToggleFavorite(pollutionA));
    expect(store.selectSnapshot(FavoritesState.items)).toEqual([]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
  });

  it('devrait vider intégralement les favoris avec ClearFavorites', () => {
    store.dispatch([new AddFavorite(pollutionA), new AddFavorite(pollutionB)]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(2);

    store.dispatch(new ClearFavorites());

    expect(store.selectSnapshot(FavoritesState.items)).toEqual([]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
    expect(store.selectSnapshot(FavoritesState.favoriteIds).size).toBe(0);
  });
});
