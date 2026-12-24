import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Article,
  AddArticleItem,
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
    return this.http.get<Article[]>(this.apiUrl);
  }

  /**
   * Récupération d'un article par son identifiant.
   */
  getOneById(id: number): Observable<Article> {
    return this.http.get<Article>(`${this.apiUrl}/${id}`);
  }

  /**
   * Création d'un article.
   */
  create(article: AddArticleItem): Observable<Article> {
    return this.http.post<Article>(this.apiUrl, article);
  }

  /**
   * Modification d'un article.
   */
  update(article: UpdateArticleItem): Observable<Article> {
    const { id, ...data } = article;

    return this.http.patch<Article>(
      `${this.apiUrl}/${id}`,
      data
    );
  }

  /**
   * Suppression d'un article.
   */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
