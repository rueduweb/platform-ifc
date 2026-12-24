import {
  Component,
  computed,
  effect,
  inject,
  OnInit,
  OnDestroy,
  signal,
} from '@angular/core';

import {
  articleSchema,
  prepareEmptyArticle,
} from '../../data/models/article.model';

import {
  SelectedMediaFile,
} from '../../../media/data/models/media.model';

import { form, FormField, FormRoot } from '@angular/forms/signals';

import { UsersApi } from '../../../user/data/services/users-api';
import { MediasApi } from '../../../media/data/services/medias-api';
import { Articles } from '../../data/services/articles';

import { Router } from '@angular/router';

import {
  CurrentUser,
  UserModel,
} from '../../../user/data/models/user.model';

import { forkJoin } from 'rxjs';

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

  readonly editing = computed(
    () => this.articles.selectedArticle() !== null
  );

  readonly article = signal(prepareEmptyArticle());

  protected readonly articleForm = form(
    this.article,
    articleSchema
  );

  protected readonly currentUser = signal<CurrentUser | null>(null);

  protected readonly users = signal<UserModel[]>([]);

  protected readonly submitting = signal(false);

  readonly isAdmin = computed(
    () => this.currentUser()?.role === 'ADMIN'
  );

  protected readonly selectedMediaFiles = signal<SelectedMediaFile[]>([]);

  protected changeAuthor(event: Event): void {
    const value = Number(
      (event.target as HTMLSelectElement).value
    );

    this.article.update(article => ({
      ...article,
      authorId: value,
    }));
  }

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
        alert(
          `Le fichier "${file.name}" possède un format non autorisé.`
        );
        continue;
      }

      if (file.size > maxSize) {
        alert(
          `Le fichier "${file.name}" dépasse la limite de 50 Mo.`
        );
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

  protected removeSelectedMedia(index: number): void {
    const files = [...this.selectedMediaFiles()];
    const [removed] = files.splice(index, 1);

    if (removed) {
      URL.revokeObjectURL(removed.previewUrl);
    }

    this.selectedMediaFiles.set(files);
  }

  constructor() {
    // authorId est obligatoire dans le formulaire.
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
            },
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

          this.article.update(article => ({
            ...article,
            authorId: user.id,
          }));
        }
      },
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
    const files = this.selectedMediaFiles();

    this.submitting.set(true);

    // 1. Création de l'article.
    this.articles.create(
      {
        ...articleData,
      },

      // 2. L'article créé est retourné par le backend.
      createdArticle => {
        // Aucun média sélectionné : création terminée.
        if (files.length === 0) {
          this.finishCreation();
          return;
        }

        // 3. Upload des médias avec l'id de l'article créé.
        const uploadRequests = files.map(selected =>
          this.mediasApi.upload(
            createdArticle.id,
            selected.file
          )
        );

        forkJoin(uploadRequests).subscribe({
          next: () => {
            // 4. Recharge l'article pour récupérer ses médias.
            this.articles.loadOne(
              createdArticle.id,
              () => this.finishCreation(),
              error => {
                console.error(
                  'Erreur lors du rechargement de l’article :',
                  error
                );

                this.finishCreation();

                alert(
                  "L'article a été créé et les médias envoyés, mais son rechargement a échoué."
                );
              }
            );
          },

          error: error => {
            console.error(
              'Erreur lors de l’upload des médias :',
              error
            );

            // Certains médias ont éventuellement pu être envoyés.
            // On recharge l'article pour récupérer son état réel.
            this.articles.loadOne(
              createdArticle.id,
              () => {
                this.finishCreation();

                alert(
                  "L'article a été créé, mais au moins un média n'a pas pu être envoyé."
                );
              },
              refreshError => {
                console.error(
                  'Erreur lors du rechargement de l’article :',
                  refreshError
                );

                this.finishCreation();

                alert(
                  "L'article a été créé, mais l'envoi de certains médias ou le rechargement a échoué."
                );
              }
            );
          },
        });
      },

      error => {
        console.error(
          'Erreur lors de la création de l’article :',
          error
        );

        this.submitting.set(false);

        alert(
          "La création de l'article a échoué."
        );
      }
    );
  }

  private finishCreation(): void {
    this.resetArticle();
    this.submitting.set(false);
  }

  onCancel(): void {
    this.resetArticle();
    this.router.navigate(['/article']);
  }

  private resetArticle(): void {
    const currentUser = this.currentUser();

    this.clearMediaPreviews();

    this.selectedMediaFiles.set([]);

    this.article.set({
      ...prepareEmptyArticle(),
      authorId: currentUser?.role === 'USER'
        ? currentUser.id
        : 0,
    });

    this.articleForm().reset();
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
