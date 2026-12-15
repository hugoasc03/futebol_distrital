import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { ClubesService } from '../../services/clubes.service';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-clube',
  styleUrl: './clube.component.scss',
  templateUrl: './clube.component.html',
})
export class ClubeComponent {
  private route = inject(ActivatedRoute);
  private service = inject(ClubesService);

  dados = toSignal(
    this.route.paramMap.pipe(switchMap((p) => this.service.obter(Number(p.get('id'))))),
  );
}
