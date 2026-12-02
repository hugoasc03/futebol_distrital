import { TestBed } from '@angular/core/testing';
import { CompeticoesService } from './competicoes.service';

describe('CompeticoesService', () => {
  let service: CompeticoesService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CompeticoesService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
