import { computed, inject, Service, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { ArticlesApi } from './articles-api';

import {
  Article,
  AddArticleItem,
  ArticlesState,
  UpdateArticleItem,
} from '../models/article.model';

@Service()
export class Articles {
  private readonly api = inject(ArticlesApi);

  private readonly state = signal<ArticlesState>({
    articles: [],
    selectedId: null,
    loading: false,
    error: null,
  });

  // Selectors

  readonly articles = computed(() => this.state().articles);

  readonly loading = computed(() => this.state().loading);

  readonly selectedArticle = computed(() => {
    const { articles, selectedId } = this.state();

    return articles.find(a => a.id === selectedId) ?? null;
  });

  readonly error = computed(() => this.state().error);

  readonly count = computed(() => this.articles().length);

  readonly sortedArticles = computed(() =>
    [...this.articles()].sort((a, b) =>
      a.title.localeCompare(b.title)
    )
  );

  // Actions

  loadArticles(): void {
    this.handleRequest(
      this.api.getAll(),
      (articles, state) => ({
        articles,
        selectedId: articles.some(a => a.id === state.selectedId)
          ? state.selectedId
          : null,
      })
    );
  }

  loadOne(
    id: number,
    onSuccess?: (article: Article) => void,
    onError?: (error: unknown) => void
  ): void {
    this.handleRequest(
      this.api.getOneById(id),
      (article, state) => {
        const exists = state.articles.some(a => a.id === article.id);

        return {
          articles: exists
            ? state.articles.map(a =>
                a.id === article.id ? article : a
              )
            : [...state.articles, article],

          selectedId: article.id,
        };
      },
      onSuccess,
      onError
    );
  }

  create(
    article: AddArticleItem,
    onSuccess?: (article: Article) => void,
    onError?: (error: unknown) => void
  ): void {
    this.handleRequest(
      this.api.create(article),
      (createdArticle, state) => ({
        articles: [...state.articles, createdArticle],
        selectedId: createdArticle.id,
      }),
      onSuccess,
      onError
    );
  }

  update(
    article: UpdateArticleItem,
    onSuccess?: (article: Article) => void,
    onError?: (error: unknown) => void
  ): void {
    this.handleRequest(
      this.api.update(article),
      (updatedArticle, state) => ({
        articles: state.articles.map(a =>
          a.id === updatedArticle.id ? updatedArticle : a
        ),
      }),
      onSuccess,
      onError
    );
  }

  delete(id: number): void {
    this.handleRequest(
      this.api.delete(id),
      (_, state) => ({
        articles: state.articles.filter(a => a.id !== id),
        selectedId: state.selectedId === id
          ? null
          : state.selectedId,
      })
    );
  }

  selectArticle(id: number): void {
    this.patchState({ selectedId: id });

    if (this.selectedArticle()) {
      return;
    }

    this.loadOne(id);
  }

  clearSelection(): void {
    this.patchState({ selectedId: null });
  }

  // Request handler

  private handleRequest<T>(
    request$: Observable<T>,
    onSuccess: (
      value: T,
      state: ArticlesState
    ) => Partial<ArticlesState>,
    afterSuccess?: (value: T) => void,
    afterError?: (error: unknown) => void
  ): void {
    this.startLoading();

    request$.subscribe({
      next: value => {
        this.patchState({
          ...onSuccess(value, this.state()),
          loading: false,
        });

        afterSuccess?.(value);
      },

      error: error => {
        this.setError('Erreur serveur');
        afterError?.(error);
      },
    });
  }

  // State management

  private patchState(
    patch:
      | Partial<ArticlesState>
      | ((state: ArticlesState) => Partial<ArticlesState>)
  ): void {
    this.state.update(state => ({
      ...state,
      ...(typeof patch === 'function'
        ? patch(state)
        : patch),
    }));
  }

  // Helpers

  private startLoading(): void {
    this.patchState({
      loading: true,
      error: null,
    });
  }

  private setError(message: string): void {
    this.patchState({
      loading: false,
      error: message,
    });
  }
}
