import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { Auth } from '../services/auth';
import { guestGuard } from './guest-guard';

describe('guestGuard', () => {
  let router: Router;

  const authMock = {
    authenticated: vi.fn(),
  };

  const executeGuard = () =>
    TestBed.runInInjectionContext(() => guestGuard({} as any, {} as any));

  beforeEach(() => {
    authMock.authenticated.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('should allow access when the user is not authenticated', () => {
    authMock.authenticated.mockReturnValue(false);

    expect(executeGuard()).toBe(true);
    expect(authMock.authenticated).toHaveBeenCalledOnce();
  });

  it('should redirect to home when the user is authenticated', () => {
    authMock.authenticated.mockReturnValue(true);

    const result = executeGuard();

    expect(result).toEqual(router.parseUrl('/home'));
    expect(authMock.authenticated).toHaveBeenCalledOnce();
  });
});
