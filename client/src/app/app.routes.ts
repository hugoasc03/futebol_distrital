import { Routes } from '@angular/router';
import { CompeticoesComponent } from './pages/competicoes/competicoes.component';
import { ClassificacaoComponent } from './pages/classificacao/classificacao.component';
import { ClubeComponent } from './pages/clube/clube.component';
import { PesquisaComponent } from './pages/pesquisa/pesquisa.component';

export const routes: Routes = [
    { path: '', component: CompeticoesComponent },
    { path: 'competicoes/:id', component: ClassificacaoComponent },
    { path: 'clubes/:id', component: ClubeComponent },
    { path: 'pesquisa', component: PesquisaComponent },
];
