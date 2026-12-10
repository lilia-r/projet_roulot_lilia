import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngxs/store';
import { Pollution } from '../../models/pollution.model';
import { FavoritesState } from '../../core/states/favorites/favorites.state';
import { ClearFavorites, RemoveFavorite } from '../../core/states/favorites/favorites.actions';
import { ToastService } from '../../services/toast.service';
import { CyberRevealDirective } from '../../shared/directives/cyber-reveal.directive';
import { HighlightPollutionDirective } from '../../shared/directives/highlight-pollution.directive';
import { PollutionLevelPipe } from '../../shared/pipes/pollution-level.pipe';

// Page dédiée "Mes Favoris" (/favoris) : consomme FavoritesState via selectSignal() en OnPush
@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    CyberRevealDirective,
    HighlightPollutionDirective,
    PollutionLevelPipe,
  ],
  templateUrl: './favorites.html',
  styleUrl: './favorites.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritesComponent {
  private store = inject(Store);
  private toast = inject(ToastService);

  // Sélecteurs NGXS réactifs exposés en Signaux
  readonly favorites = this.store.selectSignal(FavoritesState.items);
  readonly countFavorites = this.store.selectSignal(FavoritesState.countFavorites);

  // Filtres locaux de la page des favoris (en Signaux pour une réactivité immédiate en OnPush)
  searchKeyword = signal('');
  filterType = signal('');
  selectedPollution = signal<Pollution | null>(null);
  // Contrôle l'affichage de la modale HUD de confirmation avant de vider tous les favoris
  showClearConfirm = signal(false);

  typesList: string[] = ['Déchets', 'Plastique', 'Air', 'Eau', 'Chimique', 'Industriel'];

  // Liste dérivée filtrée automatiquement dès que favorites(), searchKeyword() ou filterType() change
  readonly filteredFavorites = computed(() => {
    const keyword = this.searchKeyword().toLowerCase().trim();
    const selectedType = this.filterType().toLowerCase();

    return this.favorites().filter((item) => {
      const matchesKeyword =
        !keyword ||
        item.titre?.toLowerCase().includes(keyword) ||
        item.lieu?.toLowerCase().includes(keyword);

      if (!selectedType) {
        return matchesKeyword;
      }

      const itemType = (item.type || '').toLowerCase();
      return matchesKeyword && itemType.includes(selectedType);
    });
  });

  // Classe CSS de fond correspondant au type de pollution
  getBgClass(item: Pollution): string {
    const t = (item.type ?? '').toLowerCase();
    if (t.includes('chimique') || t.includes('industriel')) return 'bg-chimique';
    if (t.includes('air')) return 'bg-air';
    if (t.includes('eau')) return 'bg-eau';
    if (t.includes('plastique')) return 'bg-plastique';
    return 'bg-dechets';
  }

  selectPollution(item: Pollution): void {
    this.selectedPollution.set(item);
  }

  closeDetail(): void {
    this.selectedPollution.set(null);
  }

  // Retire un signalement des favoris via l'action NGXS RemoveFavorite
  removeFavorite(item: Pollution, event?: Event): void {
    event?.stopPropagation();
    if (item.id === undefined) return;

    this.store.dispatch(new RemoveFavorite(item.id));
    if (this.selectedPollution()?.id === item.id) {
      this.selectedPollution.set(null);
    }
    this.toast.show(`« ${item.titre} » retiré des favoris`, 'remove');
  }

  // Ouvre la modale HUD de confirmation pour la purge globale (remplace window.confirm)
  openClearConfirm(): void {
    if (this.countFavorites() === 0) return;
    this.showClearConfirm.set(true);
  }

  // Annule la purge globale et ferme la modale de confirmation
  cancelClearConfirm(): void {
    this.showClearConfirm.set(false);
  }

  // Confirme la purge globale et dispatche ClearFavorites
  confirmClearFavorites(): void {
    this.store.dispatch(new ClearFavorites());
    this.selectedPollution.set(null);
    this.showClearConfirm.set(false);
    this.toast.show('Tous les favoris ont été vidés', 'info');
  }
}
