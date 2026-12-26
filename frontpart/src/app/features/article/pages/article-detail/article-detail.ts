import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { Article } from '../../data/models/article.model';
import { Articles } from '../../data/services/articles';

@Component({
  selector: 'app-article-detail',
  imports: [RouterLink],
  templateUrl: './article-detail.html',
  styleUrl: './article-detail.css',
})
export class ArticleDetail {

  readonly articles = inject(Articles);

  readonly id = input.required<string>();

  readonly editable = input(false); // TO DO improve when access rights will follow

  readonly edit = output<Article>();

  readonly remove = output<Article>();

  // Index du média actuellement affiché
  readonly currentMediaIndex = signal(0);

  // Média actuellement sélectionné
  readonly currentMedia = computed(() => {
    const medias = this.articles.selectedArticle()?.medias ?? [];

    if (medias.length === 0) {
      return null;
    }

    return medias[this.currentMediaIndex() % medias.length];
  });

  // Afficher le média précédent
  previousMedia(): void {
    const count = this.articles.selectedArticle()?.medias.length ?? 0;

    if (count > 1) {
      this.currentMediaIndex.update(index =>
        (index - 1 + count) % count
      );
    }
  }

  // Afficher le média suivant
  nextMedia(): void {
    const count = this.articles.selectedArticle()?.medias.length ?? 0;

    if (count > 1) {
      this.currentMediaIndex.update(index =>
        (index + 1) % count
      );
    }
  }

  constructor() {
    effect(() => {
      this.currentMediaIndex.set(0);
      this.articles.selectArticle(+this.id());
    });
  }
}
