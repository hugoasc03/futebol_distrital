import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Associacao {
  id: number;
  nome: string;
  sigla: string | null;
}

@Injectable({ providedIn: 'root' })
export class AssociacoesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/associacoes`;

  listar(): Observable<Associacao[]> {
    return this.http.get<Associacao[]>(this.apiUrl);
  }
}