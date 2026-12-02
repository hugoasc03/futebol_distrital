import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { inject } from '@angular/core';
import { AssociacoesService } from './services/associacoes';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('client');
  private associacoesService = inject(AssociacoesService);
  associacoes = toSignal(this.associacoesService.listar(), { initialValue: [] });
}
