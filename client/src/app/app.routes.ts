import { Routes } from '@angular/router';
import { CompeticoesComponent } from './pages/competicoes/competicoes.component';
import { ClassificacaoComponent } from './pages/classificacao/classificacao.component';

export const routes: Routes = [
    { path: '', component: CompeticoesComponent },
    { path: 'competicoes/:id', component: ClassificacaoComponent },
];
