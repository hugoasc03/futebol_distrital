import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Competicao {
  id: number;
  nome: string;
  divisao: number | null;
  serie: string | null;
  tipo: 'liga' | 'taca';
  associacao: string;
  epoca: string;
}

export interface LinhaClassificacao {
  clube_id: number;
  nome: string;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golos_marcados: number;
  golos_sofridos: number;
  diferenca: number;
  pontos: number;
}

export interface Jogo {
  id: number;
  jornada: number | null;
  data_hora: string | null;
  estado: 'agendado' | 'em_curso' | 'terminado' | 'adiado' | 'cancelado';
  golos_casa: number | null;
  golos_fora: number | null;
  estadio: string | null;
  casa: string;
  fora: string;
}

@Injectable({ providedIn: 'root' })
export class CompeticoesService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api/competicoes';

  listar(): Observable<Competicao[]> {
    return this.http.get<Competicao[]>(this.apiUrl);
  }

  classificacao(id: number): Observable<LinhaClassificacao[]> {
    return this.http.get<LinhaClassificacao[]>(`${this.apiUrl}/${id}/classificacao`);
  }

  jogos(id: number): Observable<Jogo[]> {
    return this.http.get<Jogo[]>(`${this.apiUrl}/${id}/jogos`);
  }
}