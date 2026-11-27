import { Routes } from '@angular/router';
import { BingoPage, HomePage, QuestionnairePage, ScansPage, TreatmentDetailPage, TreatmentsPage } from './pages';

export const routes: Routes = [
	{ path: '', component: HomePage, title: 'Home | Herstelkompas' },
	{ path: 'bingokaart', component: BingoPage, title: 'Bingokaart | Herstelkompas' },
	{ path: 'vragenlijst', component: QuestionnairePage, title: 'Vragenlijst | Herstelkompas' },
	{ path: 'scans', component: ScansPage, title: 'Scans | Herstelkompas' },
	{ path: 'behandelingen', component: TreatmentsPage, title: 'Behandelingen | Herstelkompas' },
	{ path: 'behandelingen/:id', component: TreatmentDetailPage, title: 'Behandeling | Herstelkompas' },
	{ path: '**', redirectTo: '' },
];
