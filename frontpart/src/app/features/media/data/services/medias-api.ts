import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { Media } from '../models/media.model';

@Service()
export class MediasApi {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.API_BASE_URL}`;

  /**
   * Upload d'un média associé à un article.
   * POST /api/articles/:articleId/media
   */
  upload(articleId: number, file: File): Observable<Media> {
    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<Media>(
      `${this.apiUrl}/articles/${articleId}/media`,
      formData
    );
  }

  /**
   * Suppression d'un média.
   * DELETE /api/media/:id
   */
  delete(id: string): Observable<Media> {
    return this.http.delete<Media>(
      `${this.apiUrl}/media/${id}`
    );
  }
}
