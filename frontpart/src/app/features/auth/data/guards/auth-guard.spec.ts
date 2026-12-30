import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { Auth } from '../services/auth';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  let router: Router;

  const authMock = {
    authenticated: vi.fn(),
  };

  const executeGuard = (url = '/dashboard') =>
    TestBed.runInInjectionContext(() =>
      authGuard(
        {} as any,
        { url } as any,
      ),
    );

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

  it('should allow access when the user is authenticated', () => {
    authMock.authenticated.mockReturnValue(true);

    expect(executeGuard()).toBe(true);
    expect(authMock.authenticated).toHaveBeenCalledOnce();
  });

  it('should redirect to signin when the user is not authenticated', () => {
    authMock.authenticated.mockReturnValue(false);

    const result = executeGuard();

    expect(result).toEqual(
      router.createUrlTree(['/auth/signin'], {
        queryParams: {
          returnUrl: '/dashboard',
        },
      }),
    );
  });

  it('should preserve the requested URL in the returnUrl query parameter', () => {
    authMock.authenticated.mockReturnValue(false);

    const requestedUrl = '/users?page=2';
    const result = executeGuard(requestedUrl);

    expect(router.serializeUrl(result as any)).toBe(
      '/auth/signin?returnUrl=%2Fusers%3Fpage%3D2',
    );
  });
});
