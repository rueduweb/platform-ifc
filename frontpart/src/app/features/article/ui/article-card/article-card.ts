import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Article } from '../../data/models/article.model';

@Component({
  selector: 'app-article-card',
  imports: [RouterLink],
  templateUrl: './article-card.html',
  styleUrl: './article-card.css',
})
export class ArticleCard {

  readonly article = input.required<Article>();

  readonly editable = input(false);

  readonly edit = output<Article>();

  readonly remove = output<number>();

  readonly firstElement = input(false);

  readonly preview = computed(() => {

    const txt = this.article().content;

    if (txt.length < 160)
      return txt;

    return txt.substring(0, 160) + '...';

  });

  readonly currentMediaIndex = signal(0);

  readonly currentMedia = computed(() => {
    const medias = this.article().medias;

    if (medias.length === 0) {
      return null;
    }

    return medias[this.currentMediaIndex() % medias.length];
  });

  previousMedia(): void {
    const count = this.article().medias.length;

    if (count > 1) {
      this.currentMediaIndex.update(index =>
        (index - 1 + count) % count
      );
    }
  }

  nextMedia(): void {
    const count = this.article().medias.length;

    if (count > 1) {
      this.currentMediaIndex.update(index =>
        (index + 1) % count
      );
    }
  }

  onEdit(event: Event): void {
    event.preventDefault();
    this.edit.emit(this.article());
  }

  onDelete(event: Event): void {
    event.preventDefault();
    this.remove.emit(this.article().id);
  }

}
