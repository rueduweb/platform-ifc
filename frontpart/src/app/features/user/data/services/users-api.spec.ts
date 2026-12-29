import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { UsersApi } from './users-api';
import { environment } from '../../../../../environments/environment';

import {
  CreateUserRequest,
  CurrentUser,
  DeleteUserResponse,
  UpdateCurrentUserRequest,
  UpdateUserRequest,
  UserModel,
} from '../models/user.model';

describe('UsersApi', () => {
  let service: UsersApi;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.API_BASE_URL}/users`;

  const userMock: UserModel = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    role: 'USER',
    articles: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: null,
  };

  const currentUserMock: CurrentUser = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    role: 'USER',
    articles: null,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        UsersApi,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(UsersApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('getUsers', () => {
    it('should send a GET request to the users endpoint', () => {
      service.getUsers().subscribe();

      const request = httpMock.expectOne(apiUrl);

      expect(request.request.method).toBe('GET');

      request.flush([userMock]);
    });

    it('should return the users received from the API', () => {
      let result: UserModel[] | undefined;

      service.getUsers().subscribe(users => {
        result = users;
      });

      const request = httpMock.expectOne(apiUrl);
      request.flush([userMock]);

      expect(result).toEqual([userMock]);
    });
  });

  describe('getUser', () => {
    it('should send a GET request to the user endpoint', () => {
      service.getUser(1).subscribe();

      const request = httpMock.expectOne(`${apiUrl}/1`);

      expect(request.request.method).toBe('GET');

      request.flush(userMock);
    });

    it('should return the requested user', () => {
      let result: UserModel | undefined;

      service.getUser(1).subscribe(user => {
        result = user;
      });

      const request = httpMock.expectOne(`${apiUrl}/1`);
      request.flush(userMock);

      expect(result).toEqual(userMock);
    });
  });

  describe('getCurrentUser', () => {
    it('should send a GET request to the current user endpoint', () => {
      service.getCurrentUser().subscribe();

      const request = httpMock.expectOne(`${apiUrl}/me`);

      expect(request.request.method).toBe('GET');

      request.flush(currentUserMock);
    });

    it('should return the current user received from the API', () => {
      let result: CurrentUser | undefined;

      service.getCurrentUser().subscribe(user => {
        result = user;
      });

      const request = httpMock.expectOne(`${apiUrl}/me`);
      request.flush(currentUserMock);

      expect(result).toEqual(currentUserMock);
    });
  });

  describe('createUser', () => {
    const createRequest: CreateUserRequest = {
      username: 'newuser',
      email: 'newuser@example.com',
      password: 'Password123!',
      role: 'USER',
    };

    it('should send a POST request to the users endpoint', () => {
      service.createUser(createRequest).subscribe();

      const request = httpMock.expectOne(apiUrl);

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(createRequest);

      request.flush(userMock);
    });

    it('should return the created user', () => {
      let result: UserModel | undefined;

      service.createUser(createRequest).subscribe(user => {
        result = user;
      });

      const request = httpMock.expectOne(apiUrl);
      request.flush(userMock);

      expect(result).toEqual(userMock);
    });
  });

  describe('updateCurrentUser', () => {
    const updateRequest: UpdateCurrentUserRequest = {
      username: 'updateduser',
      email: 'updated@example.com',
    };

    it('should send a PATCH request to the current user endpoint', () => {
      service.updateCurrentUser(updateRequest).subscribe();

      const request = httpMock.expectOne(`${apiUrl}/me`);

      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual(updateRequest);

      request.flush(currentUserMock);
    });

    it('should return the updated current user', () => {
      let result: CurrentUser | undefined;

      service.updateCurrentUser(updateRequest).subscribe(user => {
        result = user;
      });

      const request = httpMock.expectOne(`${apiUrl}/me`);
      request.flush(currentUserMock);

      expect(result).toEqual(currentUserMock);
    });
  });

  describe('updateUser', () => {
    const updateRequest: UpdateUserRequest = {
      username: 'updateduser',
      role: 'ADMIN',
    };

    it('should send a PATCH request to the specified user endpoint', () => {
      service.updateUser(1, updateRequest).subscribe();

      const request = httpMock.expectOne(`${apiUrl}/1`);

      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual(updateRequest);

      request.flush(userMock);
    });

    it('should return the updated user', () => {
      let result: UserModel | undefined;

      service.updateUser(1, updateRequest).subscribe(user => {
        result = user;
      });

      const request = httpMock.expectOne(`${apiUrl}/1`);
      request.flush(userMock);

      expect(result).toEqual(userMock);
    });
  });

  describe('deleteUser', () => {
    const deleteResponse: DeleteUserResponse = {
      message: 'Utilisateur supprimé',
      deletedUserId: 1,
      transferredArticlesToUserId: 2,
      transferredArticlesCount: 3,
    };

    it('should send a DELETE request to the specified user endpoint', () => {
      service.deleteUser(1, 2).subscribe();

      const request = httpMock.expectOne(`${apiUrl}/1`);

      expect(request.request.method).toBe('DELETE');
      expect(request.request.body).toEqual({
        transferArticlesToUserId: 2,
      });

      request.flush(deleteResponse);
    });

    it('should return the deletion response', () => {
      let result: DeleteUserResponse | undefined;

      service.deleteUser(1, 2).subscribe(response => {
        result = response;
      });

      const request = httpMock.expectOne(`${apiUrl}/1`);
      request.flush(deleteResponse);

      expect(result).toEqual(deleteResponse);
    });
  });
});
