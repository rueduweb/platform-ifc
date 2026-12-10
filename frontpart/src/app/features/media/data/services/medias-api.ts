
import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { UploadedMedia } from '../models/media.model';

@Service()
export class MediasApi {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.API_BASE_URL}/medias/upload`;

  /**
   * Upload d'une image
   */
  uploadImage(file: File): Observable<UploadedMedia> {
    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<UploadedMedia>(
      `${this.apiUrl}/image`,
      formData
    );
  }

  /**
   * Upload d'une vidéo
   */
  uploadVideo(file: File): Observable<UploadedMedia> {
    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<UploadedMedia>(
      `${this.apiUrl}/video`,
      formData
    );
  }

  /**
   * Upload automatique selon le type du fichier
   */
  upload(file: File): Observable<UploadedMedia> {

    if (file.type.startsWith('image/')) {
      return this.uploadImage(file);
    }

    if (file.type.startsWith('video/')) {
      return this.uploadVideo(file);
    }

    return throwError(
      () => new Error('Type de média non autorisé.')
    );
  }
}
