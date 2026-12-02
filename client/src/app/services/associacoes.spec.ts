import { TestBed } from '@angular/core/testing';
import { Associacoes } from './associacoes';

describe('Associacoes', () => {
  let service: Associacoes;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Associacoes);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
