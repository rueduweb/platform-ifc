import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';

import { Signup } from './signup';
import { Auth } from '../../data/services/auth';

describe('Signup', () => {
  let component: Signup;
  let fixture: ComponentFixture<Signup>;
  let router: Router;

  let authMock: {
    loading: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string | null>>;
    signup: ReturnType<typeof vi.fn>;
  };

  const getInput = (id: string): HTMLInputElement =>
    fixture.nativeElement.querySelector(`#${id}`);

  const fillField = (id: string, value: string): void => {
    const input = getInput(id);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  };

  const fillValidForm = (): void => {
    fillField('username', 'JoueurTest');
    fillField('email', 'joueur@example.com');
    fillField('password', 'password123');
    fillField('confirmPassword', 'password123');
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
    authMock = {
      loading: signal(false),
      error: signal<string | null>(null),
      signup: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [Signup],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Signup);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);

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

  it('should initialize the form with empty fields', () => {
    expect(component.signupModel()).toEqual({
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    });
  });

  it('should expose the Auth service', () => {
    expect(component.auth).toBe(authMock);
  });

  it('should render the signup title', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent)
      .toContain('Créer mon compte');
  });

  it('should render all four inputs', () => {
    expect(getInput('username')).toBeTruthy();
    expect(getInput('email')).toBeTruthy();
    expect(getInput('password')).toBeTruthy();
    expect(getInput('confirmPassword')).toBeTruthy();
  });

  it('should render a link to the signin page', () => {
    const link: HTMLAnchorElement =
      fixture.nativeElement.querySelector('.signup-register-link');

    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('/auth');
  });

  it('should disable the submit button when the form is invalid', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.signup-submit');

    expect(button.disabled).toBe(true);
  });

  it('should update the model when fields are filled', () => {
    fillValidForm();

    expect(component.signupModel()).toEqual({
      username: 'JoueurTest',
      email: 'joueur@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    });
  });

  it('should display an error when the username is empty after interaction', () => {
    fillField('username', '');

    expect(fixture.nativeElement.textContent)
      .toContain('Le pseudo est obligatoire.');
  });

  it('should display an error when the email is empty after interaction', () => {
    fillField('email', '');

    expect(fixture.nativeElement.textContent)
      .toContain("L'adresse email est obligatoire.");
  });

  it('should display an error for an invalid email', () => {
    fillField('email', 'adresse-invalide');

    expect(fixture.nativeElement.textContent)
      .toContain("L'adresse email n'est pas valide.");
  });

  it('should display an error when the password is empty after interaction', () => {
    fillField('password', '');

    expect(fixture.nativeElement.textContent)
      .toContain('Le mot de passe est obligatoire.');
  });

  it('should reject a password shorter than eight characters', () => {
    fillField('password', 'abc123');

    expect(fixture.nativeElement.textContent)
      .toContain('Le mot de passe doit contenir au moins 8 caractères.');
  });

  it('should display an error when the password confirmation is empty', () => {
    fillField('confirmPassword', '');

    expect(fixture.nativeElement.textContent)
      .toContain('Veuillez confirmer votre mot de passe.');
  });

  it('should reject passwords that do not match', () => {
    fillField('password', 'password123');
    fillField('confirmPassword', 'different123');

    expect(fixture.nativeElement.textContent)
      .toContain('Les mots de passe ne correspondent pas.');
  });

  it('should enable the submit button when all fields are valid', () => {
    fillValidForm();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.signup-submit');

    expect(button.disabled).toBe(false);
  });

  it('should call Auth.signup with the form data', async () => {
    authMock.signup.mockResolvedValue(true);

    fillValidForm();
    await submitForm();

    expect(authMock.signup).toHaveBeenCalledOnce();
    expect(authMock.signup).toHaveBeenCalledWith({
      username: 'JoueurTest',
      email: 'joueur@example.com',
      password: 'password123',
    });
  });

  it('should not send the password confirmation to Auth.signup', async () => {
    authMock.signup.mockResolvedValue(true);

    fillValidForm();
    await submitForm();

    const request = authMock.signup.mock.calls[0][0];

    expect(request).not.toHaveProperty('confirmPassword');
  });

  it('should display the service error when signup fails', async () => {
    authMock.signup.mockImplementation(async () => {
      authMock.error.set('Cette adresse email existe déjà.');
      return false;
    });

    fillValidForm();
    await submitForm();

    expect(fixture.nativeElement.textContent)
      .toContain('Cette adresse email existe déjà.');
  });

  it('should not call Auth.signup when the form is invalid', async () => {
    await submitForm();

    expect(authMock.signup).not.toHaveBeenCalled();
  });

  it('should not navigate automatically after successful signup', async () => {
    authMock.signup.mockResolvedValue(true);

    fillValidForm();
    await submitForm();

    expect(router.url).toBe('/');
  });
});

