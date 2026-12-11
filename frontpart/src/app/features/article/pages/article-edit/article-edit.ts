import { Component, computed, effect, inject, OnDestroy, signal, untracked } from '@angular/core';
import { articleSchema, prepareEmptyArticle, ArticleMedia, UpdateArticleItem } from '../../data/models/article.model';
import { MediasApi } from '../../../media/data/services/medias-api';
import { UploadedMedia } from '../../../media/data/models/media.model';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { UsersApi } from '../../../user/data/services/users-api';
import { Articles } from '../../data/services/articles';
import { Router } from '@angular/router';

import { CurrentUser, UserModel } from '../../../user/data/models/user.model';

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

  // Utilisateur connecté
  protected readonly currentUser = signal<CurrentUser | null>(null);

  // Liste des utilisateurs
  protected readonly users = signal<UserModel[]>([]);

  readonly isAdmin = computed(
    () => this.currentUser()?.role === 'ADMIN'
  );

  readonly article = signal(prepareEmptyArticle());

  protected readonly articleEditForm = form(this.article, articleSchema);

  protected readonly submitting = signal(false);

  // Média existant
  protected readonly existingMediaUrl = signal<string | null>(null);

  protected readonly existingMediaType = signal<'IMAGE' | 'VIDEO' | null>(null);

  // Nouveau fichier sélectionné localement
  protected readonly selectedMediaFile = signal<File | null>(null);

  // Prévisualisation du nouveau média
  protected readonly mediaPreviewUrl = signal<string | null>(null);

  // Indique si le média existant doit être supprimé
  protected readonly mediaRemoved = signal(false);

  // URL à afficher : nouveau fichier ou média existant
  protected readonly displayMediaUrl = computed(() => {
    return this.mediaPreviewUrl() ??
      (this.mediaRemoved() ? null : this.existingMediaUrl());
  });

  // Type du média sélectionné
  protected readonly selectedMediaType = computed(() => {

    const file = this.selectedMediaFile();

    if (file?.type.startsWith('image/')) return 'IMAGE';
    if (file?.type.startsWith('video/')) return 'VIDEO';

    return this.mediaRemoved() ? null : this.existingMediaType();
  });

  constructor() {

    this.usersService.getCurrentUser().subscribe({
      next: user => {

        this.currentUser.set(user);

        if (user.role === 'ADMIN') {

          this.usersService.getUsers().subscribe({
            next: users => this.users.set(users)
          });

        } else {

          this.users.set([{
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            articles: user.articles,
            createdAt: null,
            updatedAt: null
          }]);

        }
      }

    });

    // Initialisation à partir de l'article sélectionné
    effect(() => {

      const selected = this.articles.selectedArticle();

      if (!selected) {
        untracked(() => {
          this.router.navigate(['/article']);
        });
        return;
      }

      // Initialisation sans suivre les autres signaux.
      untracked(() => {
        this.clearMediaPreview();

        this.selectedMediaFile.set(null);
        this.mediaRemoved.set(false);

        this.existingMediaUrl.set(selected.media?.url ?? null);
        this.existingMediaType.set(selected.media?.type ?? null);

        this.article.set({
          title: selected.title,
          description: selected.description,
          content: selected.content,
          authorId: selected.authorId,
          media: null
        });
      });
    });
  }

  // Changement d'auteur
  protected changeAuthor(event: Event): void {

    const value = Number(
      (event.target as HTMLSelectElement).value
    );

    this.article.update(article => ({
      ...article,
      authorId: value
    }));

  }

  // Sélection d'un média
  protected onMediaSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/webm'
    ];

    if (!allowedTypes.includes(file.type)) {
      alert('Format de fichier non autorisé.');
      input.value = '';
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      alert('Le fichier ne doit pas dépasser 50 Mo.');
      input.value = '';
      return;
    }

    this.clearMediaPreview();

    this.selectedMediaFile.set(file);

    // Un nouveau fichier remplace le média précédent
    this.mediaRemoved.set(false);

    this.mediaPreviewUrl.set(
      URL.createObjectURL(file)
    );

  }

  // Suppression du média
  protected removeMedia(): void {

    this.clearMediaPreview();

    this.selectedMediaFile.set(null);

    this.article.update(article => ({
      ...article,
      media: null
    }));

    this.mediaRemoved.set(true);

  }

  private clearMediaPreview(): void {

    const url = this.mediaPreviewUrl();

    if (url) {
      URL.revokeObjectURL(url);
      this.mediaPreviewUrl.set(null);
    }

  }

  onSubmit(): void {
    this.articleEditForm().markAsTouched();

    if (!this.articleEditForm().valid() || this.submitting()) {
      return;
    }

    const selected = this.articles.selectedArticle();

    if (!selected) {
      return;
    }

    const file = this.selectedMediaFile();

    this.submitting.set(true);

    // Cas 1 : remplacement du média
    if (file) {
      this.mediasApi.upload(file).subscribe({
        next: uploadedMedia => {
          this.updateArticle({
            ...this.article(),
            id: selected.id,
            media: this.mapUploadedMedia(uploadedMedia),
          });
        },

        error: error => {
          console.error('Erreur lors de l’upload du média :', error);

          this.submitting.set(false);

          alert( "L'envoi du média a échoué. L'article n'a pas été modifié.");
        },
      });

      return;
    }

    // Cas 2 : conservation ou suppression du média existant
    const { media, ...articleFields } = this.article();

    const payload: UpdateArticleItem = {
      ...articleFields,
      id: selected.id,
      ...(this.mediaRemoved() ? { removeMedia: true } : {}),
    };

    this.updateArticle(payload);
  }

  // Annulation
  onCancel(): void {

    this.clearMediaPreview();

    this.selectedMediaFile.set(null);
    this.mediaRemoved.set(false);

    this.articles.clearSelection();

    this.article.set(prepareEmptyArticle());

    this.router.navigate(['/article']);

  }

  private mapUploadedMedia(media: UploadedMedia): ArticleMedia {
    return {
      publicId: media.publicId,
      url: media.url,
      type: media.resourceType === 'image' ? 'IMAGE' : 'VIDEO',
      format: media.format,
      size: media.size,
      width: media.width,
      height: media.height,
    };
  }

  private updateArticle(payload: UpdateArticleItem): void {
    this.articles.update(
      payload,

      // Succès de la mise à jour
      updatedArticle => {
        this.selectedMediaFile.set(null);

        this.clearMediaPreview();

        this.existingMediaUrl.set(
          updatedArticle.media?.url ?? null
        );

        this.existingMediaType.set(
          updatedArticle.media?.type ?? null
        );

        this.mediaRemoved.set(false);

        this.submitting.set(false);

        this.articles.clearSelection();

        this.router.navigate(['/article']);
      },

      // Échec de la mise à jour
      error => {
        console.error(
          'Erreur lors de la modification de l’article :',
          error
        );

        this.submitting.set(false);

        alert("La modification de l'article a échoué. Vérifie les informations et réessaie.");
      }
    );
  }

  ngOnDestroy(): void {
    this.clearMediaPreview();
  }
}
