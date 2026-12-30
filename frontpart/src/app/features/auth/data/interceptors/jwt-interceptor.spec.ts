import {
  HttpErrorResponse,
  HttpHandlerFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { lastValueFrom, of, throwError } from 'rxjs';

import { jwtInterceptor } from '../../data/interceptors/jwt-interceptor';
import { Auth } from '../../data/services/auth';

describe('jwtInterceptor', () => {
  const AUTH_API_URL = 'http://localhost:3000/api/auth';

  let authMock: {
    accessToken: ReturnType<typeof signal<string | null>>;
    logout: ReturnType<typeof vi.fn>;
  };

  let routerMock: {
    url: string;
    navigate: ReturnType<typeof vi.fn>;
  };

  const createRequest = (
    url = 'http://localhost:3000/api/users',
  ): HttpRequest<unknown> => new HttpRequest('GET', url);

  const executeInterceptor = (
    request: HttpRequest<unknown>,
    next: HttpHandlerFn,
  ) =>
    TestBed.runInInjectionContext(() =>
      jwtInterceptor(request, next),
    );

  beforeEach(() => {
    authMock = {
      accessToken: signal<string | null>(null),
      logout: vi.fn(),
    };

    routerMock = {
      url: '/dashboard/users',
      navigate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: authMock },
        { provide: Router, useValue: routerMock },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(jwtInterceptor).toBeTruthy();
  });

  it('should not add a JWT to the signin request', async () => {
    authMock.accessToken.set('test-token');

    const request = createRequest(`${AUTH_API_URL}/signin`);
    const next = vi.fn((req: HttpRequest<unknown>) =>
      of(new HttpResponse({ status: 200 })),
    );

    await lastValueFrom(executeInterceptor(request, next));

    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith(request);
    expect(next.mock.calls[0][0].headers.has('Authorization')).toBe(false);
  });

  it('should not add a JWT to the signup request', async () => {
    authMock.accessToken.set('test-token');

    const request = createRequest(`${AUTH_API_URL}/signup`);
    const next = vi.fn((req: HttpRequest<unknown>) =>
      of(new HttpResponse({ status: 201 })),
    );

    await lastValueFrom(executeInterceptor(request, next));

    expect(next).toHaveBeenCalledWith(request);
    expect(next.mock.calls[0][0].headers.has('Authorization')).toBe(false);
  });

  it('should leave the request unchanged when no token is available', async () => {
    const request = createRequest();
    const next = vi.fn((req: HttpRequest<unknown>) =>
      of(new HttpResponse({ status: 200 })),
    );

    await lastValueFrom(executeInterceptor(request, next));

    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith(request);
    expect(next.mock.calls[0][0]).toBe(request);
    expect(request.headers.has('Authorization')).toBe(false);
  });

  it('should add the Bearer token to the Authorization header', async () => {
    authMock.accessToken.set('my-jwt-token');

    const request = createRequest();
    const next = vi.fn((req: HttpRequest<unknown>) =>
      of(new HttpResponse({ status: 200 })),
    );

    await lastValueFrom(executeInterceptor(request, next));

    const forwardedRequest = next.mock.calls[0][0];

    expect(forwardedRequest.headers.get('Authorization'))
      .toBe('Bearer my-jwt-token');
  });

  it('should clone the request instead of modifying the original', async () => {
    authMock.accessToken.set('my-jwt-token');

    const request = createRequest();
    const next = vi.fn((req: HttpRequest<unknown>) =>
      of(new HttpResponse({ status: 200 })),
    );

    await lastValueFrom(executeInterceptor(request, next));

    const forwardedRequest = next.mock.calls[0][0];

    expect(forwardedRequest).not.toBe(request);
    expect(request.headers.has('Authorization')).toBe(false);
    expect(forwardedRequest.headers.has('Authorization')).toBe(true);
  });

  it('should not logout when the request succeeds', async () => {
    authMock.accessToken.set('my-jwt-token');

    const request = createRequest();
    const next = vi.fn(() =>
      of(new HttpResponse({ status: 200 })),
    );

    await lastValueFrom(executeInterceptor(request, next));

    expect(authMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should logout when the server responds with HTTP 401', async () => {
    authMock.accessToken.set('expired-token');

    const request = createRequest();
    const error = new HttpErrorResponse({ status: 401 });

    const next = vi.fn(() => throwError(() => error));

    await expect(
      lastValueFrom(executeInterceptor(request, next)),
    ).rejects.toBe(error);

    expect(authMock.logout).toHaveBeenCalledOnce();
  });

  it('should redirect to signin after an HTTP 401', async () => {
    authMock.accessToken.set('expired-token');

    const request = createRequest();
    const error = new HttpErrorResponse({ status: 401 });

    const next = vi.fn(() => throwError(() => error));

    await expect(
      lastValueFrom(executeInterceptor(request, next)),
    ).rejects.toBe(error);

    expect(routerMock.navigate).toHaveBeenCalledWith(
      ['/auth/signin'],
      {
        queryParams: {
          returnUrl: '/dashboard/users',
        },
      },
    );
  });

  it('should not logout when the server responds with HTTP 403', async () => {
    authMock.accessToken.set('my-jwt-token');

    const request = createRequest();
    const error = new HttpErrorResponse({ status: 403 });

    const next = vi.fn(() => throwError(() => error));

    await expect(
      lastValueFrom(executeInterceptor(request, next)),
    ).rejects.toBe(error);

    expect(authMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should not logout when the server responds with HTTP 500', async () => {
    authMock.accessToken.set('my-jwt-token');

    const request = createRequest();
    const error = new HttpErrorResponse({ status: 500 });

    const next = vi.fn(() => throwError(() => error));

    await expect(
      lastValueFrom(executeInterceptor(request, next)),
    ).rejects.toBe(error);

    expect(authMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should propagate non-HTTP errors without logging out', async () => {
    authMock.accessToken.set('my-jwt-token');

    const request = createRequest();
    const error = new Error('Unexpected error');

    const next = vi.fn(() => throwError(() => error));

    await expect(
      lastValueFrom(executeInterceptor(request, next)),
    ).rejects.toBe(error);

    expect(authMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });
});
