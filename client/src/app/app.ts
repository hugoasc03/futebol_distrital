import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { inject } from '@angular/core';
import { AssociacoesService } from './services/associacoes';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('client');
  private associacoesService = inject(AssociacoesService);
  private router = inject(Router);
  associacoes = toSignal(this.associacoesService.listar(), { initialValue: [] });

  pesquisar(texto: string) {
    const q = texto.trim();
    if (q) this.router.navigate(['/pesquisa'], { queryParams: { q } });
  }
}
