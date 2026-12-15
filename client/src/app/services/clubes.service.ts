import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Clube {
  id: number;
  nome: string;
  sigla: string | null;
  localidade: string | null;
  nome_estadio: string | null;
  ano_fundacao: number | null;
  associacao: string;
}

export interface ClubeResumo {
  id: number;
  nome: string;
  sigla: string | null;
  localidade: string | null;
  associacao: string;
}

export interface JogoClube {
  id: number;
  jornada: number | null;
  data_hora: string | null;
  estado: 'agendado' | 'em_curso' | 'terminado' | 'adiado' | 'cancelado';
  golos_casa: number | null;
  golos_fora: number | null;
  competicao_id: number;
  competicao: string;
  epoca: string;
  casa_id: number;
  casa: string;
  fora_id: number;
  fora: string;
}

export interface ClubeDetalhe {
  clube: Clube;
  jogos: JogoClube[];
}

@Injectable({ providedIn: 'root' })
export class ClubesService {
  private http = inject(HttpClient);

  obter(id: number): Observable<ClubeDetalhe> {
    return this.http.get<ClubeDetalhe>(`${environment.apiUrl}/clubes/${id}`);
  }

  pesquisar(q: string): Observable<ClubeResumo[]> {
    return this.http.get<ClubeResumo[]>(`${environment.apiUrl}/clubes`, { params: { q } });
  }
}