import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';

import { Signin } from './signin';
import { Auth } from '../../data/services/auth';

describe('Signin', () => {
  let component: Signin;
  let fixture: ComponentFixture<Signin>;
  let router: Router;

  let authMock: {
    loading: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string | null>>;
    signin: ReturnType<typeof vi.fn>;
  };

  let returnUrl: string | null;

  const getInput = (id: string): HTMLInputElement =>
    fixture.nativeElement.querySelector(`#${id}`);

  const fillField = (id: string, value: string): void => {
    const input = getInput(id);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  };

  const submitForm = async (): Promise<void> => {
    const form: HTMLFormElement =
      fixture.nativeElement.querySelector('form');

    form.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    returnUrl = null;

    authMock = {
      loading: signal(false),
      error: signal<string | null>(null),
      signin: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [Signin],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: {
                get: (key: string) =>
                  key === 'returnUrl' ? returnUrl : null,
              },
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Signin);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the form with empty credentials', () => {
    expect(component.signinModel()).toEqual({
      email: '',
      password: '',
    });
  });

  it('should expose the Auth loading and error signals', () => {
    expect(component.loading).toBe(authMock.loading);
    expect(component.error).toBe(authMock.error);
  });

  it('should render the signin title', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent)
      .toContain('Connexion');
  });

  it('should render email and password inputs', () => {
    expect(getInput('email')).toBeTruthy();
    expect(getInput('password')).toBeTruthy();
  });

  it('should render a link to the registration page', () => {
    const link: HTMLAnchorElement =
      fixture.nativeElement.querySelector('.signin-register-link');

    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('/auth/register');
  });

  it('should disable the submit button when the form is invalid', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.signin-submit');

    expect(button.disabled).toBe(true);
  });

  it('should update the form model when fields are filled', () => {
    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');

    expect(component.signinModel()).toEqual({
      email: 'joueur@example.com',
      password: 'password123',
    });
  });

  it('should display an error for an invalid email', () => {
    fillField('email', 'adresse-invalide');

    expect(fixture.nativeElement.textContent)
      .toContain('Veuillez saisir une adresse email valide.');
  });

  it('should display an error when the email is empty after interaction', () => {
    fillField('email', '');

    expect(fixture.nativeElement.textContent)
      .toContain('L’adresse email est obligatoire.');
  });

  it('should display an error when the password is empty after interaction', () => {
    fillField('password', '');

    expect(fixture.nativeElement.textContent)
      .toContain('Le mot de passe est obligatoire.');
  });

  it('should enable the submit button when the form is valid', () => {
    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.signin-submit');

    expect(button.disabled).toBe(false);
  });

  it('should display the authentication error', () => {
    authMock.error.set('Identifiants incorrects.');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Identifiants incorrects.');
  });

  it('should call Auth.signin with the entered credentials', async () => {
    authMock.signin.mockResolvedValue(false);

    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');

    await submitForm();

    expect(authMock.signin).toHaveBeenCalledOnce();
    expect(authMock.signin).toHaveBeenCalledWith({
      email: 'joueur@example.com',
      password: 'password123',
    });
  });

  it('should navigate to /home after successful signin by default', async () => {
    authMock.signin.mockResolvedValue(true);

    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');

    await submitForm();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('should navigate to the requested internal returnUrl after successful signin', async () => {
    returnUrl = '/dashboard';

    authMock.signin.mockResolvedValue(true);

    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');

    await submitForm();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it('should reject an external returnUrl', async () => {
    returnUrl = '//example.com';

    authMock.signin.mockResolvedValue(true);

    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');

    await submitForm();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('should reject a returnUrl that does not start with a slash', async () => {
    returnUrl = 'https://example.com';

    authMock.signin.mockResolvedValue(true);

    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');

    await submitForm();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('should not navigate when authentication fails', async () => {
    authMock.signin.mockResolvedValue(false);

    fillField('email', 'joueur@example.com');
    fillField('password', 'wrong-password');

    await submitForm();

    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('should display the service error when authentication fails', async () => {
    authMock.signin.mockImplementation(async () => {
      authMock.error.set('Identifiants incorrects.');
      return false;
    });

    fillField('email', 'joueur@example.com');
    fillField('password', 'wrong-password');

    await submitForm();

    expect(fixture.nativeElement.textContent)
      .toContain('Identifiants incorrects.');
  });
});

