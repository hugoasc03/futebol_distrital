import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Competicao {
  id: number;
  nome: string;
  divisao: number | null;
  serie: string | null;
  tipo: 'liga' | 'taca';
  associacao: string;
  epoca: string;
  associacao_id: number;
  epoca_id: number;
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
  casa_id: number;
  fora_id: number;
}

export interface Epoca {
  id: number;
  designacao: string;
}

@Injectable({ providedIn: 'root' })
export class CompeticoesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/competicoes`;

  listar(filtros: { associacao?: number | null; epoca?: number | null } = {}): Observable<Competicao[]> {
    let params = new HttpParams();
    if (filtros.associacao) params = params.set('associacao', filtros.associacao);
    if (filtros.epoca) params = params.set('epoca', filtros.epoca);
    return this.http.get<Competicao[]>(this.apiUrl, { params });
  }

  epocas(): Observable<Epoca[]> {
    return this.http.get<Epoca[]>(`${environment.apiUrl}/epocas`);
  }

  classificacao(id: number): Observable<LinhaClassificacao[]> {
    return this.http.get<LinhaClassificacao[]>(`${this.apiUrl}/${id}/classificacao`);
  }

  jogos(id: number): Observable<Jogo[]> {
    return this.http.get<Jogo[]>(`${this.apiUrl}/${id}/jogos`);
  }
}