import { TestBed } from '@angular/core/testing';

import { RegulsApi } from './regul-api';

describe('RegulApi', () => {
  let service: RegulsApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RegulsApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
