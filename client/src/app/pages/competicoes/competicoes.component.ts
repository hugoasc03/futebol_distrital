import { Component } from '@angular/core';
import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CompeticoesService } from '../../services/competicoes.service';

@Component({
  imports: [RouterLink],
  selector: 'app-competicoes',
  styleUrl: './competicoes.component.scss',
  templateUrl: './competicoes.component.html',
})
export class CompeticoesComponent {
  private service = inject(CompeticoesService);
  competicoes = toSignal(this.service.listar(), { initialValue: [] });
}
