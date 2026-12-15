import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { ClubeResumo, ClubesService } from '../../services/clubes.service';

@Component({
  imports: [RouterLink],
  selector: 'app-pesquisa',
  styleUrl: './pesquisa.component.scss',
  templateUrl: './pesquisa.component.html',
})
export class PesquisaComponent {
  private route = inject(ActivatedRoute);
  private service = inject(ClubesService);

  termo = toSignal(this.route.queryParamMap.pipe(map((p) => p.get('q') ?? '')), { initialValue: '' });

  resultados = toSignal(
    this.route.queryParamMap.pipe(switchMap((p) => this.service.pesquisar(p.get('q') ?? ''))),
    { initialValue: [] as ClubeResumo[] }
  );
}
