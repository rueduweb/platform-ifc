import { Component, computed, effect, inject, OnInit, OnDestroy, signal } from '@angular/core';

import { ArticleMedia, articleSchema, prepareEmptyArticle } from '../../data/models/article.model';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { UsersApi } from '../../../user/data/services/users-api';
import { MediasApi } from '../../../media/data/services/medias-api';
import { Articles } from '../../data/services/articles';
import { Router } from '@angular/router';

import { CurrentUser, UserModel } from '../../../user/data/models/user.model';

import { UploadedMedia } from '../../../media/data/models/media.model';

@Component({
  selector: 'app-article-form',
  imports: [FormField, FormRoot],
  templateUrl: './article-form.html',
  styleUrl: './article-form.css',
})
export class ArticleForm implements OnInit, OnDestroy {
  private readonly usersService = inject(UsersApi);
  private readonly mediasApi = inject(MediasApi);
  private readonly articles = inject(Articles);
  private readonly router = inject(Router);

  readonly editing = computed(() => this.articles.selectedArticle() !== null);

  readonly article = signal(prepareEmptyArticle());

  protected readonly articleForm = form(this.article, articleSchema);

  protected readonly currentUser = signal<CurrentUser | null>(null);

  protected readonly users = signal<UserModel[]>([]);

  protected readonly submitting = signal(false);

  readonly isAdmin = computed(
    () => this.currentUser()?.role === 'ADMIN'
  );

  protected changeAuthor(event: Event) {
    const value = Number((event.target as HTMLSelectElement).value);

    this.article.update(article => ({
      ...article,
      authorId: value
    }));
  }

  protected readonly selectedMediaFile = signal<File | null>(null);

  protected readonly mediaPreviewUrl = signal<string | null>(null);

  protected readonly selectedMediaType = computed(() => {
    const file = this.selectedMediaFile();

    if (file?.type.startsWith('image/')) return 'IMAGE';

    if (file?.type.startsWith('video/')) return 'VIDEO';

    return null;
  });

  protected onMediaSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];

    if (!allowedTypes.includes(file.type)) {
      alert('Format de fichier non autorisé.');
      input.value = '';
      return;
    }

    // Limite indicative : 50 Mo
    if (file.size > 50 * 1024 * 1024) {
      alert('Le fichier ne doit pas dépasser 50 Mo.');
      input.value = '';
      return;
    }

    this.clearMediaPreview();

    this.selectedMediaFile.set(file);

    this.mediaPreviewUrl.set(URL.createObjectURL(file));
  }

  protected removeMedia(): void {
    this.clearMediaPreview();

    this.selectedMediaFile.set(null);
  }

  private clearMediaPreview(): void {
    const url = this.mediaPreviewUrl();

    if (url) {
      URL.revokeObjectURL(url);
      this.mediaPreviewUrl.set(null);
    }
  }

  constructor() { // à ajouter parce que authorId est obligatoire.
    effect(() => {
      const user = this.currentUser();

      if (user && !this.isAdmin()) {
        this.article.update(article => ({
          ...article,
          authorId: user.id,
        }));
      }
    });
  }

  ngOnInit(): void {
    this.articles.clearSelection();

    this.usersService.getCurrentUser().subscribe({
      next: user => {
        this.currentUser.set(user);

        if (user.role === 'ADMIN') {
          this.usersService.getUsers().subscribe({
            next: users => {
              this.users.set(users);
            }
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

          this.article.update(article => ({
            ...article,
            authorId: user.id
          }));
        }
      }
    });
  }


  onSubmit(): void {

    this.articleForm().markAsTouched();

    if (!this.articleForm().valid() || this.submitting()) {
      return;
    }

    if (this.articleForm().dirty()) {
      this.articles.clearSelection();
    }

    const articleData = this.article();
    const file = this.selectedMediaFile();

    this.submitting.set(true);

    // Cas 1 : création sans média
    if (!file) {
      this.articles.create(
        {
          ...articleData,
          media: null
        },
        () => {
          this.resetArticle();
          this.submitting.set(false);
        },
        error => {
          console.error('Erreur création article :', error);
          this.submitting.set(false);
        }
      );

      return;
    }

    // Cas 2 : upload du média avant la création
    this.mediasApi.upload(file).subscribe({
      next: uploadedMedia => {
        const media = this.mapUploadedMedia(uploadedMedia);

        this.articles.create(
          {
            ...articleData,
            media
          },
          () => {
            this.resetArticle();
            this.submitting.set(false);
          },
          error => {
            console.error('Erreur création article :', error);
            this.submitting.set(false);
          }
        );
      },

      error: error => {
        console.error('Erreur upload média :', error);

        this.submitting.set(false);

        alert(
          "Impossible d'envoyer le média. L'article n'a pas été créé."
        );
      }
    });
  }

  onCancel(): void {
    this.resetArticle();
    this.router.navigate(['/article']);
  }

  private resetArticle(): void {
    const currentUser = this.currentUser();

    this.clearMediaPreview();
    this.selectedMediaFile.set(null);

    this.article.set({
      ...prepareEmptyArticle(),
      authorId: currentUser?.role === 'USER' ? currentUser.id : 0
    });

    this.articleForm().reset();
  }

  private mapUploadedMedia(media: UploadedMedia): ArticleMedia {
    return {
      publicId: media.publicId,
      url: media.url,
      type: media.resourceType === 'image' ? 'IMAGE' : 'VIDEO',
      format: media.format,
      size: media.size,
      width: media.width,
      height: media.height
    };
  }

  ngOnDestroy(): void {
    this.clearMediaPreview();
  }

}
