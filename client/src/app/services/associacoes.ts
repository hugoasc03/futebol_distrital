import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Associacao {
  id: number;
  nome: string;
  sigla: string | null;
}

@Injectable({ providedIn: 'root' })
export class AssociacoesService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api/associacoes';

  listar(): Observable<Associacao[]> {
    return this.http.get<Associacao[]>(this.apiUrl);
  }
}