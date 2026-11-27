import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { DirectusService } from './directus.service';
import { Activity, Question, Treatment } from './models';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="home-page">
    <h1>Welkom, Rosalie</h1>
    <p>Fijn dat je er bent. hier kun je verder met je behandeling</p>
    <section class="welcome-panel">
      <div><h2>Ga verder met je vragenlijst</h2><p>Vul de vragenlijst in en krijg meer inzicht in hoe het met je gaat.</p><a routerLink="/vragenlijst">Verder met vragenlijst <img class="arrow-image" src="/img/Pijltje.png" alt=""></a></div>
      <img class="questionnaire-image" src="/img/vragenlijst.png" alt="Illustratie van een vragenlijst">
    </section>
    </div>
  `,
})
export class HomePage {}

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="page-header"><h1>Bingokaart</h1><p class="subtitle">Jouw tempo, onze steun.</p></header>
    <form class="bingo-form" (ngSubmit)="save()">
      <section class="bingo-grid" *ngIf="activities.length; else loading">
        <div class="bingo-card" *ngFor="let activity of activities; let i = index" [class.state-0]="activity.state === 0" [class.state-1]="activity.state === 1" [class.state-2]="activity.state === 2">
          <button type="button" class="bingo-activity" (click)="cardOpenIndex = cardOpenIndex === i ? -1 : i" [attr.aria-expanded]="cardOpenIndex === i"><span>{{ activity.label }}</span></button>
          <fieldset class="bingo-options" *ngIf="cardOpenIndex === i" [attr.aria-label]="activity.label">
            <label><input type="radio" [name]="'state-' + i" [value]="0" [checked]="activity.state === 0" (change)="setState(i, 0)">Niet gedaan</label>
            <label><input type="radio" [name]="'state-' + i" [value]="1" [checked]="activity.state === 1" (change)="setState(i, 1)">Mee bezig</label>
            <label><input type="radio" [name]="'state-' + i" [value]="2" [checked]="activity.state === 2" (change)="setState(i, 2)">Gedaan</label>
          </fieldset>
        </div>
      </section>
      <ng-template #loading><div class="empty-state">Je kaart wordt klaargezet…</div></ng-template>
      <p class="save-message" role="status">{{ message }}</p>
      <button class="source-submit" type="submit" [disabled]="saving">{{ saving ? 'Opslaan…' : 'Opslaan' }}</button>
    </form>
  `,
})
export class BingoPage implements OnInit {
  private readonly directus = inject(DirectusService);
  readonly today = new Date();
  activities: Activity[] = [];
  cardOpenIndex = -1;
  saving = false;
  message = '';
  get completedCount(): number { return this.activities.filter((item) => item.state === 2).length; }
  ngOnInit(): void {
    forkJoin({ activities: this.directus.getActivities(), treatments: this.directus.getTreatments() }).subscribe(({ activities, treatments }) => {
      const today = new Date().toISOString().slice(0, 10);
      const saved = treatments.find((item) => item.datum.slice(0, 10) === today)?.bingokaart ?? [];
      this.activities = activities.map((item) => ({
        ...item,
        state: saved.find((activity) => String(activity.id) === String(item.id))?.state ?? item.state ?? 0,
      }));
    });
  }
  setState(index: number, state: number): void { this.activities[index] = { ...this.activities[index], state }; this.cardOpenIndex = -1; }
  stateName(state: number): string { return ['Nog niet', 'Deels', 'Gelukt'][state] ?? 'Nog niet'; }
  statusIcon(state: number): string { return ['○', '◐', '✓'][state] ?? '○'; }
  save(): void {
    this.saving = true;
    this.directus.saveBingo(this.activities).subscribe({ next: () => { this.saving = false; this.message = 'Je dag is opgeslagen. Goed gedaan!'; }, error: () => { this.saving = false; this.message = 'Opslaan is niet gelukt. Probeer het nog eens.'; } });
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="questionnaire-section">
      <header class="page-header"><h1>Vragenlijst</h1><p class="subtitle">Hoe heb je vandaag ervaren?</p><p class="visually-hidden">Kies bij elke vraag een waarde tussen de 0 en de 100. Des te hoger de waarde, des te meer u instemt met de vraag</p></header>
      <div class="question-container" *ngIf="questions.length; else questionLoading">
        <form class="source-question-form" (ngSubmit)="submit()">
          <fieldset *ngIf="questions[current] as question">
            <legend>Vraag {{ current + 1 }} van 4:<span>{{ question.vraag }}</span></legend>
            <div class="input-wrapper">
              <label class="visually-hidden" for="question-range">Kies de mate van instemming.</label>
              <input id="question-range" type="range" min="0" max="100" step="10" [(ngModel)]="answers[current]" name="answer-{{ current }}">
              <span>Oneens</span><span>Neutraal</span><span>Eens</span>
            </div>
          </fieldset>
          <div class="question-controls">
            <button type="button" class="btn-nav btn-prev" *ngIf="current > 0" (click)="previous()">‹ <span>Vorige</span></button>
            <button type="button" class="btn-nav btn-next" *ngIf="current < 3" (click)="next()"><span>Volgende</span> ›</button>
            <button type="submit" class="source-submit" *ngIf="current === 3" [disabled]="saving">{{ saving ? 'Versturen…' : 'Verstuur vragenlijst' }}</button>
          </div>
          <p class="save-message" role="status">{{ message }}</p>
        </form>
      </div>
      <ng-template #questionLoading><div class="empty-state">Je vragen worden klaargezet…</div></ng-template>
    </section>
  `,
})
export class QuestionnairePage implements OnInit {
  private readonly directus = inject(DirectusService);
  readonly labels = ['Energie', 'Rust', 'Verbondenheid', 'Plezier'];
  questions: Question[] = [];
  answers = [50, 50, 50, 50];
  current = 0;
  saving = false;
  message = '';
  ngOnInit(): void {
    this.directus.getQuestions().subscribe((items) => {
      this.questions = this.labels.map((_, index) => {
        const matches = items.filter((question) => Number(question.stofje) === index + 1);
        return matches[Math.floor(Math.random() * Math.max(matches.length, 1))] ?? { stofje: index + 1, vraag: `Hoe voelde je je vandaag?` };
      });
    });
  }
  moodText(value: number): string { return value < 25 ? 'Een lastige dag' : value < 50 ? 'Het mag er zijn' : value < 75 ? 'Best goed' : 'Een fijn moment'; }
  previous(): void { if (this.current > 0) this.current--; }
  next(): void { if (this.current < 3) this.current++; }
  submit(): void {
    this.saving = true;
    const answers = this.questions.map((question, index) => ({ vraag: question.vraag, stofje: question.stofje, antwoord: this.answers[index], label: this.labels[index] }));
    this.directus.saveQuestionnaire(answers).subscribe({ next: () => { this.saving = false; this.message = 'Je check-in is bewaard. Dankjewel dat je even stilstond bij jezelf.'; }, error: () => { this.saving = false; this.message = 'Opslaan is niet gelukt. Probeer het nog eens.'; } });
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="scans-section">
      <header class="page-header"><h1>Scans</h1><p class="subtitle">Upload hier de gemaakte scans</p></header>
      <div class="scan-form-container">
        <form class="source-scan-form" (ngSubmit)="submit()">
          <fieldset><legend>Scan voor de surfsessie</legend><div class="scan-file-wrap"><input required type="file" accept="image/*" id="scan-before" (change)="pickFile($event, 'before')"><label class="file-label" for="scan-before"><img *ngIf="beforePreview" [src]="beforePreview" alt=""><span>Upload afbeelding</span></label></div><label class="desc-label">Beschrijving Scan 1<input required type="text" name="beforeDescription" [(ngModel)]="beforeDescription"></label></fieldset>
          <fieldset><legend>Scan na de surfsessie</legend><div class="scan-file-wrap"><input required type="file" accept="image/*" id="scan-after" (change)="pickFile($event, 'after')"><label class="file-label" for="scan-after"><img *ngIf="afterPreview" [src]="afterPreview" alt=""><span>Upload afbeelding</span></label></div><label class="desc-label">Beschrijving Scan 2<input required type="text" name="afterDescription" [(ngModel)]="afterDescription"></label></fieldset>
          <p class="save-message" role="status">{{ message }}</p>
          <button type="submit" class="source-submit" [disabled]="saving">{{ saving ? 'Versturen…' : 'Vestuur' }}</button>
        </form>
      </div>
    </section>
  `,
})
export class ScansPage {
  private readonly directus = inject(DirectusService);
  beforeFile?: File; afterFile?: File; beforePreview = ''; afterPreview = '';
  beforeDescription = ''; afterDescription = ''; saving = false; message = '';
  pickFile(event: Event, position: 'before' | 'after'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) { this.message = 'Kies een afbeelding kleiner dan 8 MB.'; return; }
    this.message = '';
    if (position === 'before') { this.beforeFile = file; this.beforePreview = URL.createObjectURL(file); }
    else { this.afterFile = file; this.afterPreview = URL.createObjectURL(file); }
  }
  submit(): void {
    if (!this.beforeFile || !this.afterFile) { this.message = 'Kies eerst een afbeelding voor én na de behandeling.'; return; }
    this.saving = true; this.message = '';
    this.directus.saveScans(this.beforeFile, this.beforeDescription, this.afterFile, this.afterDescription).subscribe({
      next: () => { this.saving = false; this.message = 'Je scans zijn opgeslagen bij de behandeling van vandaag.'; },
      error: () => { this.saving = false; this.message = 'Opslaan is niet gelukt. Controleer je verbinding en probeer opnieuw.'; },
    });
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="treatment-section">
      <header class="page-header"><h1>Behandelingen</h1><p class="subtitle">Jouw overzicht</p></header>
      <div class="filter-sort-bar">
        <div class="filter-container"><button class="filter-button" type="button" (click)="filterOpen = !filterOpen"><img src="/icons/filteren_icon.svg" alt="">Filteren <span>⌄</span></button>
          <div class="filter-menu" *ngIf="filterOpen"><strong>Filter op periode</strong><label><input type="radio" name="period" value="all" [(ngModel)]="period">Alle behandelingen</label><label><input type="radio" name="period" value="1" [(ngModel)]="period">Deze maand</label><label><input type="radio" name="period" value="3" [(ngModel)]="period">Laatste 3 maanden</label><label><input type="radio" name="period" value="6" [(ngModel)]="period">Laatste 6 maanden</label><button type="button" (click)="filterOpen = false">Toepassen</button></div>
        </div>
        <form class="sort-form" (ngSubmit)="$event.preventDefault()"><label for="sort-select">Sorteren op:</label><select id="sort-select" name="sort" [(ngModel)]="sort"><option value="newest">Nieuwste</option><option value="oldest">Oudste</option></select><button type="submit">Sorteren</button></form>
      </div>
      <p class="active-filter" *ngIf="period !== 'all'">Datum: {{ period === '1' ? 'Deze maand' : 'Laatste ' + period + ' maanden' }} <button type="button" (click)="period = 'all'" aria-label="Filter verwijderen">×</button></p>
      <header class="treatment-header"><span>Beschrijving</span><span>Datum</span></header>
      <ul class="treatment-list" *ngIf="filtered.length; else noTreatments"><li *ngFor="let treatment of filtered"><a class="treatment-card" [routerLink]="['/behandelingen', treatment.id]"><article><header class="treatment-info"><p class="treatment-label">Beschrijving</p><h2>{{ treatment.omschrijving || 'Geen beschrijving' }}</h2></header><section class="date-block"><p class="treatment-label">Datum</p><time>{{ treatment.datum | date:'d/M/yyyy' }}</time></section><span class="treatment-arrow">→</span></article></a></li></ul>
      <ng-template #noTreatments><p class="empty-treatments">Geen behandelingen gevonden.</p></ng-template>
    </section>
  `,
})
export class TreatmentsPage implements OnInit {
  private readonly directus = inject(DirectusService);
  treatments: Treatment[] = []; period = 'all'; sort = 'newest'; filterOpen = false;
  ngOnInit(): void { this.directus.getTreatments().subscribe((items) => this.treatments = items); }
  get filtered(): Treatment[] {
    const cutoff = this.period === 'all' ? 0 : Date.now() - Number(this.period) * 30 * 24 * 60 * 60 * 1000;
    return this.treatments.filter((item) => !cutoff || new Date(item.datum).getTime() >= cutoff)
      .sort((a, b) => this.sort === 'newest' ? b.datum.localeCompare(a.datum) : a.datum.localeCompare(b.datum));
  }
  summary(treatment: Treatment): string {
    const pieces = [treatment.bingokaart?.length ? 'Bingokaart ingevuld' : '', treatment.vragenlijst?.length ? 'Check-in afgerond' : '', treatment.scans?.length ? 'Scans toegevoegd' : ''].filter(Boolean);
    return pieces.join(' · ') || 'Een moment uit jouw herstelreis';
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <a class="back-link" routerLink="/behandelingen">← Terug naar behandelingen</a>
    <ng-container *ngIf="treatment; else missing"><header class="page-heading detail-heading"><div><p class="eyebrow">EEN MOMENT UIT JOUW REIS</p><h1>{{ treatment.datum | date:'d MMMM y' }}</h1><p class="intro">{{ treatment.omschrijving || 'Dit heb je vandaag voor jezelf vastgelegd.' }}</p></div><span class="date-chip">✦ &nbsp;Herstelmoment</span></header>
      <section class="detail-section" *ngIf="treatment.bingokaart?.length"><div class="detail-section-title"><span class="detail-icon">✳</span><div><h2>Mijn bingokaart</h2><p>Activiteiten van deze dag</p></div></div><div class="detail-bingo"><div *ngFor="let activity of treatment.bingokaart"><span [class.is-done]="activity.state === 2">{{ activity.state === 2 ? '✓' : activity.state === 1 ? '◐' : '○' }}</span>{{ activity.label }}</div></div></section>
      <section class="detail-section" *ngIf="treatment.vragenlijst?.length"><div class="detail-section-title"><span class="detail-icon lilac">♡</span><div><h2>Mijn check-in</h2><p>Hoe je je voelde</p></div></div><div class="answer-list"><div *ngFor="let answer of treatment.vragenlijst"><span><small>{{ answer.label || 'Check-in' }}</small><strong>{{ answer.vraag }}</strong></span><b>{{ answer.antwoord }}%</b></div></div></section>
      <section class="detail-section" *ngFor="let scan of treatment.scans"><div class="detail-section-title"><span class="detail-icon peach">◉</span><div><h2>Mijn scans</h2><p>Voor en na</p></div></div><div class="scan-detail-grid"><article><img *ngIf="asset(scan.scan_before)" [src]="asset(scan.scan_before)" alt="Scan voor de behandeling"><div *ngIf="!asset(scan.scan_before)" class="scan-placeholder">Voor de behandeling</div><p>{{ scan.scan_before_desc || 'Geen beschrijving toegevoegd.' }}</p></article><article><img *ngIf="asset(scan.scan_after)" [src]="asset(scan.scan_after)" alt="Scan na de behandeling"><div *ngIf="!asset(scan.scan_after)" class="scan-placeholder after-placeholder">Na de behandeling</div><p>{{ scan.scan_after_desc || 'Geen beschrijving toegevoegd.' }}</p></article></div></section>
      <div class="empty-state" *ngIf="!treatment.bingokaart?.length && !treatment.vragenlijst?.length && !treatment.scans?.length"><strong>Dit moment is nog leeg</strong><p>Er zijn nog geen activiteiten, check-ins of scans aan gekoppeld.</p></div>
    </ng-container>
    <ng-template #missing><div class="empty-state"><strong>Moment niet gevonden</strong><p>Dit herstelmoment bestaat niet of is nog niet beschikbaar.</p><a class="text-link" routerLink="/behandelingen">Terug naar je overzicht →</a></div></ng-template>
  `,
})
export class TreatmentDetailPage implements OnInit {
  private readonly directus = inject(DirectusService);
  private readonly route = inject(ActivatedRoute);
  treatment?: Treatment;
  ngOnInit(): void { this.route.paramMap.subscribe((params) => { const id = params.get('id'); if (id) this.directus.getTreatment(id).subscribe((item) => this.treatment = item); }); }
  asset(id: string | { id: string } | undefined): string | null { return this.directus.getAssetUrl(id); }
}
