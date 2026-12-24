import {
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  signal,
  untracked,
} from '@angular/core';

import {
  articleSchema,
  prepareEmptyArticle,
} from '../../data/models/article.model';

import { Media, SelectedMediaFile } from '../../../media/data/models/media.model';
import { MediasApi } from '../../../media/data/services/medias-api';

import { form, FormField, FormRoot } from '@angular/forms/signals';

import { UsersApi } from '../../../user/data/services/users-api';
import { Articles } from '../../data/services/articles';

import { Router } from '@angular/router';
import { CurrentUser, UserModel } from '../../../user/data/models/user.model';

import { forkJoin, of } from 'rxjs';

@Component({
  selector: 'app-article-edit',
  imports: [FormField, FormRoot],
  templateUrl: './article-edit.html',
  styleUrl: './article-edit.css',
})
export class ArticleEdit implements OnDestroy {
  private readonly usersService = inject(UsersApi);
  private readonly mediasApi = inject(MediasApi);
  private readonly articles = inject(Articles);
  private readonly router = inject(Router);

  protected readonly currentUser = signal<CurrentUser | null>(null);
  protected readonly users = signal<UserModel[]>([]);

  readonly isAdmin = computed(() => this.currentUser()?.role === 'ADMIN');

  readonly article = signal(prepareEmptyArticle());
  protected readonly articleEditForm = form(this.article, articleSchema);

  protected readonly submitting = signal(false);

  // Médias déjà enregistrés sur le serveur.
  protected readonly existingMedias = computed(
    () => this.articles.selectedArticle()?.medias ?? []
  );

  // Identifiants des médias qui seront supprimés à l'enregistrement.
  protected readonly mediasToRemove = signal<string[]>([]);

  // Nouveaux fichiers sélectionnés et leurs aperçus locaux.
  protected readonly selectedMediaFiles = signal<SelectedMediaFile[]>([]);

  // Médias existants qui ne sont pas marqués pour suppression.
  protected readonly visibleExistingMedias = computed(() => {
    const removedIds = this.mediasToRemove();

    return this.existingMedias().filter(
      media => !removedIds.includes(media.id)
    );
  });

  constructor() {
    this.usersService.getCurrentUser().subscribe({
      next: user => {
        this.currentUser.set(user);

        if (user.role === 'ADMIN') {
          this.usersService.getUsers().subscribe({
            next: users => this.users.set(users),
          });
        } else {
          this.users.set([{
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            articles: user.articles,
            createdAt: null,
            updatedAt: null,
          }]);
        }
      },
    });

    effect(() => {
      const selected = this.articles.selectedArticle();

      if (!selected) {
        untracked(() => this.router.navigate(['/article']));
        return;
      }

      untracked(() => {
        this.clearMediaPreviews();
        this.selectedMediaFiles.set([]);
        this.mediasToRemove.set([]);

        this.article.set({
          title: selected.title,
          description: selected.description,
          content: selected.content,
          authorId: selected.authorId,
        });
      });
    });
  }

  protected changeAuthor(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);

    this.article.update(article => ({
      ...article,
      authorId: value,
    }));
  }

  /**
   * Sélection de plusieurs fichiers.
   */
  protected onMediaSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    if (!files.length) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];

    const maxSize = 50 * 1024 * 1024;

    const currentFiles = this.selectedMediaFiles();

    const newFiles: SelectedMediaFile[] = [];

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        alert(`Le fichier "${file.name}" possède un format non autorisé.`);
        continue;
      }

      if (file.size > maxSize) {
        alert(`Le fichier "${file.name}" dépasse la limite de 50 Mo.`);
        continue;
      }

      newFiles.push({
        file,
        type: file.type.startsWith('image/') ? 'image' : 'video',
        previewUrl: URL.createObjectURL(file),
      });
    }

    this.selectedMediaFiles.set([
      ...currentFiles,
      ...newFiles,
    ]);

    // Permet de sélectionner à nouveau le même fichier.
    input.value = '';
  }

  /**
   * Retire un nouveau fichier de la sélection.
   * Aucun appel API n'est nécessaire.
   */
  protected removeSelectedMedia(index: number): void {
    const files = [...this.selectedMediaFiles()];
    const [removed] = files.splice(index, 1);

    if (removed) {
      URL.revokeObjectURL(removed.previewUrl);
    }

    this.selectedMediaFiles.set(files);
  }

  /**
   * Marque un média existant pour suppression.
   */
  protected removeExistingMedia(media: Media): void {
    this.mediasToRemove.update(ids =>
      ids.includes(media.id) ? ids : [...ids, media.id]
    );
  }

  /**
   * Annule la suppression d'un média existant.
   */
  protected restoreExistingMedia(mediaId: string): void {
    this.mediasToRemove.update(ids =>
      ids.filter(id => id !== mediaId)
    );
  }

  onSubmit(): void {
    this.articleEditForm().markAsTouched();

    if (!this.articleEditForm().valid() || this.submitting()) {
      return;
    }

    const selected = this.articles.selectedArticle();

    if (!selected) return;

    this.submitting.set(true);

    const payload = {
      id: selected.id,
      title: this.article().title,
      description: this.article().description,
      content: this.article().content,
    };

    // 1. Mise à jour des champs de l'article.
    this.articles.update(
      payload,
      () => this.saveMediaChanges(selected.id),
      error => {
        console.error('Erreur lors de la modification de l’article :', error);
        this.submitting.set(false);
        alert("La modification de l'article a échoué.");
      }
    );
  }

  /**
   * 2. Upload des nouveaux fichiers.
   * 3. Suppression des médias marqués.
   * 4. Rechargement de l'article.
   */
  private saveMediaChanges(articleId: number): void {
    const uploadRequests = this.selectedMediaFiles().map(selected =>
      this.mediasApi.upload(articleId, selected.file)
    );

    const deleteRequests = this.mediasToRemove().map(mediaId =>
      this.mediasApi.delete(mediaId)
    );

    const uploads$ = uploadRequests.length
      ? forkJoin(uploadRequests)
      : of([]);

    const deletions$ = deleteRequests.length
      ? forkJoin(deleteRequests)
      : of([]);

    uploads$.subscribe({
      next: () => {
        deletions$.subscribe({
          next: () => this.refreshArticle(articleId),
          error: error => {
            console.error('Erreur lors de la suppression des médias :', error);
            this.refreshAfterMediaError(articleId);
          },
        });
      },
      error: error => {
        console.error('Erreur lors de l’upload des médias :', error);
        this.refreshAfterMediaError(articleId);
      },
    });
  }

  /**
   * Recharge l'article pour récupérer ses médias réels depuis le backend.
   */
  private refreshArticle(articleId: number): void {
    this.articles.loadOne(
      articleId,
      () => {
        this.finishUpdate();
      },
      error => {
        console.error('Erreur lors du rechargement de l’article :', error);
        this.submitting.set(false);
        alert(
          "Les opérations sur les médias sont terminées, mais le rechargement de l'article a échoué."
        );
      }
    );
  }

  /**
   * Même en cas d'erreur sur un upload ou une suppression,
   * on recharge l'article car certaines opérations ont pu réussir.
   */
  private refreshAfterMediaError(articleId: number): void {
    this.articles.loadOne(
      articleId,
      () => {
        this.clearMediaPreviews();
        this.selectedMediaFiles.set([]);
        this.mediasToRemove.set([]);
        this.submitting.set(false);

        alert(
          "Certaines opérations sur les médias ont échoué. L'article a été rechargé pour afficher son état actuel."
        );
      },
      error => {
        console.error('Erreur lors du rechargement de l’article :', error);
        this.submitting.set(false);
        alert(
          "Une opération sur les médias a échoué et l'article n'a pas pu être rechargé."
        );
      }
    );
  }

  private finishUpdate(): void {
    this.clearMediaPreviews();
    this.selectedMediaFiles.set([]);
    this.mediasToRemove.set([]);
    this.submitting.set(false);

    this.articles.clearSelection();
    this.router.navigate(['/article']);
  }

  onCancel(): void {
    this.clearMediaPreviews();
    this.selectedMediaFiles.set([]);
    this.mediasToRemove.set([]);

    this.articles.clearSelection();
    this.article.set(prepareEmptyArticle());

    this.router.navigate(['/article']);
  }

  private clearMediaPreviews(): void {
    for (const selected of this.selectedMediaFiles()) {
      URL.revokeObjectURL(selected.previewUrl);
    }
  }

  ngOnDestroy(): void {
    this.clearMediaPreviews();
  }
}
