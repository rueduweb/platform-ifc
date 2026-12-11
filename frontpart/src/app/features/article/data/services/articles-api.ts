import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';

import {
  Article,
  AddArticleItem,
  ArticleMedia,
  ArticleApiResponse,
  UpdateArticleItem,
} from '../models/article.model';

import { environment } from '../../../../../environments/environment';

@Service()
export class ArticlesApi {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.API_BASE_URL}/articles`;

  /**
   * Récupération de tous les articles.
   */
  getAll(): Observable<Article[]> {
    return this.http
      .get<ArticleApiResponse[]>(this.apiUrl)
      .pipe(
        map(articles =>
          articles.map(article => this.mapArticle(article))
        )
      );
  }

  /**
   * Récupération d'un article par son identifiant.
   */
  getOneById(id: number): Observable<Article> {
    return this.http
      .get<ArticleApiResponse>(`${this.apiUrl}/${id}`)
      .pipe(
        map(article => this.mapArticle(article))
      );
  }

  /**
   * Création d'un article.
   */
  create(article: AddArticleItem): Observable<Article> {
    return this.http
      .post<ArticleApiResponse>(this.apiUrl, article)
      .pipe(
        map(response => this.mapArticle(response))
      );
  }

  /**
   * Modification d'un article.
   */
  update(article: UpdateArticleItem): Observable<Article> {
    const { id, ...data } = article;

    return this.http
      .patch<ArticleApiResponse>(
        `${this.apiUrl}/${id}`,
        data
      )
      .pipe(
        map(response => this.mapArticle(response))
      );
  }

  /**
   * Suppression d'un article.
   */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Conversion de la réponse API vers le modèle métier Angular.
   */
  private mapArticle(response: ArticleApiResponse): Article {
    const {
      mediaUrl,
      mediaType,
      mediaPublicId,
      mediaFormat,
      mediaSize,
      mediaWidth,
      mediaHeight,
      ...article
    } = response;

    const hasMedia =
      mediaUrl != null &&
      mediaType != null &&
      mediaPublicId != null &&
      mediaFormat != null &&
      mediaSize != null;

    const media: ArticleMedia | null = hasMedia
      ? {
          url: mediaUrl,
          type: mediaType,
          publicId: mediaPublicId,
          format: mediaFormat,
          size: mediaSize,
          ...(mediaWidth != null ? { width: mediaWidth } : {}),
          ...(mediaHeight != null ? { height: mediaHeight } : {}),
        }
      : null;

    return {
      ...article,
      media,
    };
  }
}
