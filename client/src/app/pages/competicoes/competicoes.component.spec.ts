import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompeticoesComponent } from './competicoes.component';

describe('CompeticoesComponent', () => {
  let component: CompeticoesComponent;
  let fixture: ComponentFixture<CompeticoesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompeticoesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CompeticoesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
