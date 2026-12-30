import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { Auth } from '../services/auth';
import { adminGuard } from './admin-guard';

describe('adminGuard', () => {
  let router: Router;

  const authMock = {
    authenticated: vi.fn(),
    isAdmin: vi.fn(),
  };

  const executeGuard = (url = '/dashboard') =>
    TestBed.runInInjectionContext(() =>
      adminGuard(
        {} as any,
        { url } as any,
      ),
    );

  beforeEach(() => {
    authMock.authenticated.mockReset();
    authMock.isAdmin.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
      ],
    });

    router = TestBed.inject(Router);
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

    expect(authMock.isAdmin).not.toHaveBeenCalled();
  });

  it('should redirect to forbidden when the user is authenticated but not admin', () => {
    authMock.authenticated.mockReturnValue(true);
    authMock.isAdmin.mockReturnValue(false);

    const result = executeGuard();

    expect(result).toEqual(router.parseUrl('/forbidden'));
    expect(authMock.authenticated).toHaveBeenCalledOnce();
    expect(authMock.isAdmin).toHaveBeenCalledOnce();
  });

  it('should allow access when the user is authenticated and admin', () => {
    authMock.authenticated.mockReturnValue(true);
    authMock.isAdmin.mockReturnValue(true);

    expect(executeGuard()).toBe(true);
    expect(authMock.authenticated).toHaveBeenCalledOnce();
    expect(authMock.isAdmin).toHaveBeenCalledOnce();
  });

  it('should preserve the requested URL when redirecting an unauthenticated user', () => {
    authMock.authenticated.mockReturnValue(false);

    const requestedUrl = '/users?page=2';
    const result = executeGuard(requestedUrl);

    expect(router.serializeUrl(result as any)).toBe(
      '/auth/signin?returnUrl=%2Fusers%3Fpage%3D2',
    );
  });
});
