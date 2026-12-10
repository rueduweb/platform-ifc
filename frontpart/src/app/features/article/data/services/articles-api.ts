import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import {
  Article,
  AddArticleItem,
  ArticleMedia,
  ArticleApiResponse,
  UpdateArticleItem
} from '../models/article.model';

import { environment } from '../../../../../environments/environment';

@Service()
export class ArticlesApi {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.API_BASE_URL}/articles`;

  getAll(): Observable<Article[]> {
    // return this.http.get<Article[]>(this.apiUrl);
    return this.http
      .get<ArticleApiResponse[]>(this.apiUrl)
      .pipe(
        map(articles => articles.map(article => this.mapArticle(article)))
      );
  }

  getOneById(id: number): Observable<Article> {
    // return this.http.get<Article>(`${this.apiUrl}/${id}`);
    return this.http
      .get<ArticleApiResponse>(`${this.apiUrl}/${id}`)
      .pipe(
        map(article => this.mapArticle(article))
      );
  }

  create(article: AddArticleItem): Observable<Article> {
    // return this.http.post<Article>(this.apiUrl, article);
    return this.http
      .post<ArticleApiResponse>(this.apiUrl, article)
      .pipe(
        map(response => this.mapArticle(response))
      );
  }

  // TODO refacto update() pour le nouveau modèle ArticleMedia
  update(article: UpdateArticleItem): Observable<Article> {

    const { id, ...data } = article;

    return this.http.patch<ArticleApiResponse>(
      `${this.apiUrl}/${id}`,
      data
    ).pipe(
      map(response => this.mapArticle(response))
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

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

    const media: ArticleMedia | null =
      mediaUrl !== null &&
      mediaType !== null &&
      mediaPublicId !== null &&
      mediaFormat !== null &&
      mediaSize !== null
        ? {
            url: mediaUrl,
            type: mediaType,
            publicId: mediaPublicId,
            format: mediaFormat,
            size: mediaSize,
            ...(mediaWidth !== null ? { width: mediaWidth } : {}),
            ...(mediaHeight !== null ? { height: mediaHeight } : {}),
          }
        : null;

    return {
      ...article,
      media,
    };
  }

}
