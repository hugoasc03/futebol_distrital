import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { RouterLink } from '@angular/router';
import { CompeticoesService, Competicao } from '../../services/competicoes.service';
import { AssociacoesService } from '../../services/associacoes';

@Component({
  imports: [RouterLink],
  selector: 'app-competicoes',
  styleUrl: './competicoes.component.scss',
  templateUrl: './competicoes.component.html',
})
export class CompeticoesComponent {
  private service = inject(CompeticoesService);

  associacoes = toSignal(inject(AssociacoesService).listar(), { initialValue: [] });
  epocas = toSignal(this.service.epocas(), { initialValue: [] });

  associacaoId = signal<number | null>(null);
  epocaId = signal<number | null>(null);

  competicoes = toSignal(
    toObservable(computed(() => ({ associacao: this.associacaoId(), epoca: this.epocaId() }))).pipe(
      switchMap((filtros) => this.service.listar(filtros))
    ),
    { initialValue: [] as Competicao[] }
  );

  grupos = computed(() => {
    const mapa = new Map<string, Competicao[]>();
    for (const c of this.competicoes()) {
      const lista = mapa.get(c.associacao) ?? [];
      lista.push(c);
      mapa.set(c.associacao, lista);
    }
    return [...mapa.entries()].map(([associacao, competicoes]) => ({ associacao, competicoes }));
  });

  escolherAssociacao(valor: string) {
    this.associacaoId.set(valor ? Number(valor) : null);
  }

  escolherEpoca(valor: string) {
    this.epocaId.set(valor ? Number(valor) : null);
  }
}
