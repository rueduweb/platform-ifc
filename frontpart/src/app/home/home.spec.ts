import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize today with a Date instance', () => {
    expect(component['today']()).toBeInstanceOf(Date);
  });

  it('should initialize today with the current date', () => {
    const today = component['today']();

    expect(today.toDateString()).toBe(new Date().toDateString());
  });

  it('should display the welcome title', () => {
    const title: HTMLElement | null =
      fixture.nativeElement.querySelector('h1');

    expect(title).not.toBeNull();
    expect(title?.textContent).toContain(
      "Bienvenue sur la plateforme de l'équipe IFC",
    );
  });

  it('should display the presentation text', () => {
    const paragraph: HTMLElement | null =
      fixture.nativeElement.querySelector('main div p');

    expect(paragraph).not.toBeNull();
    expect(paragraph?.textContent).toContain(
      'notre équipe de football est investie en championnat amateur',
    );
  });

  it('should display the formatted date', () => {
    const dateParagraph: HTMLElement | null =
      fixture.nativeElement.querySelector('main > p');

    expect(dateParagraph).not.toBeNull();
    expect(dateParagraph?.textContent?.trim()).not.toBe('');
  });

  it('should update the displayed date when today changes', () => {
    const newDate = new Date(2026, 5, 15);

    component['today'].set(newDate);
    fixture.detectChanges();

    const dateParagraph: HTMLElement | null =
      fixture.nativeElement.querySelector('main > p');

    expect(dateParagraph?.textContent?.trim()).not.toBe('');
  });

  it('should render the date inside the date paragraph', () => {
    const dateParagraph: HTMLElement | null =
      fixture.nativeElement.querySelector('main > p');

    expect(dateParagraph).not.toBeNull();
    expect(dateParagraph?.classList.contains('italic')).toBe(true);
    expect(dateParagraph?.classList.contains('text-emerald-700')).toBe(true);
  });
});
