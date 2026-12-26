import { TestBed } from '@angular/core/testing';

import { MediasApi } from './medias-api.js';

describe('MediasApi', () => {
  let service: MediasApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MediasApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
