import { Component } from '@angular/core';
import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CompeticoesService } from '../../services/competicoes.service';
import { DatePipe } from '@angular/common';
import { Jogo } from '../../services/competicoes.service';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-classificacao',
  styleUrl: './classificacao.component.scss',
  templateUrl: './classificacao.component.html',
})
export class ClassificacaoComponent {
  private service = inject(CompeticoesService);
  private id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  linhas = toSignal(this.service.classificacao(this.id), { initialValue: [] });
  jogos = toSignal(this.service.jogos(this.id), { initialValue: [] });

  jogosPorJornada = computed(() => {
    const mapa = new Map<number | null, Jogo[]>();
    for (const j of this.jogos()) {
      const lista = mapa.get(j.jornada) ?? [];
      lista.push(j);
      mapa.set(j.jornada, lista);
    }
    return [...mapa.entries()].map(([jornada, jogos]) => ({ jornada, jogos }));
  });
}
