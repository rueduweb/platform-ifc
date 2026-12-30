import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../../../../environments/environment';
import {
  SigninRequest,
  SigninResponse,
  SignupRequest,
  SignupResponse,
} from '../models/auth.model';
import { AuthApi } from './auth-api';

describe('AuthApi', () => {
  let service: AuthApi;
  let httpTestingController: HttpTestingController;

  const apiUrl = `${environment.API_BASE_URL}/auth`;

  const signupRequest: SignupRequest = {
    username: 'testuser',
    email: 'test@example.com',
    password: 'Password123!',
  };

  const signinRequest: SigninRequest = {
    email: 'test@example.com',
    password: 'Password123!',
  };

  const signupResponse: SignupResponse = {
    user: {
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
    },
    access_token: 'signup-token',
  };

  const signinResponse: SigninResponse = {
    user: {
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      role: 'USER',
    },
    access_token: 'signin-token',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuthApi);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('signup', () => {
    it('should send a POST request to the signup endpoint', () => {
      service.signup(signupRequest).subscribe();

      const request = httpTestingController.expectOne(
        `${apiUrl}/signup`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(signupRequest);

      request.flush(signupResponse);
    });

    it('should return the signup response', () => {
      let result: SignupResponse | undefined;

      service.signup(signupRequest).subscribe(response => {
        result = response;
      });

      const request = httpTestingController.expectOne(
        `${apiUrl}/signup`,
      );

      request.flush(signupResponse);

      expect(result).toEqual(signupResponse);
    });

    it('should propagate an HTTP error', () => {
      let receivedError: unknown;

      service.signup(signupRequest).subscribe({
        error: error => {
          receivedError = error;
        },
      });

      const request = httpTestingController.expectOne(
        `${apiUrl}/signup`,
      );

      request.flush(
        { message: 'Email déjà utilisé.' },
        {
          status: 409,
          statusText: 'Conflict',
        },
      );

      expect(receivedError).toBeTruthy();
    });
  });

  describe('signin', () => {
    it('should send a POST request to the signin endpoint', () => {
      service.signin(signinRequest).subscribe();

      const request = httpTestingController.expectOne(
        `${apiUrl}/signin`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(signinRequest);

      request.flush(signinResponse);
    });

    it('should return the signin response', () => {
      let result: SigninResponse | undefined;

      service.signin(signinRequest).subscribe(response => {
        result = response;
      });

      const request = httpTestingController.expectOne(
        `${apiUrl}/signin`,
      );

      request.flush(signinResponse);

      expect(result).toEqual(signinResponse);
    });

    it('should propagate an HTTP error', () => {
      let receivedError: unknown;

      service.signin(signinRequest).subscribe({
        error: error => {
          receivedError = error;
        },
      });

      const request = httpTestingController.expectOne(
        `${apiUrl}/signin`,
      );

      request.flush(
        { message: 'Identifiants incorrects.' },
        {
          status: 401,
          statusText: 'Unauthorized',
        },
      );

      expect(receivedError).toBeTruthy();
    });
  });
});
