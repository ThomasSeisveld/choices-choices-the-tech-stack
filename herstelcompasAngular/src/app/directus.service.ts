import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { Activity, DirectusResponse, Question, ScanRecord, Treatment } from './models';

const DEMO_ACTIVITIES: Activity[] = [
  { id: 1, label: 'Werk hervatten zonder belemmeringen.', state: 0 },
  { id: 2, label: 'Sporten in de groep.', state: 0 },
  { id: 3, label: 'Verjaardagen/feestjes bezoeken zonder belemmeringen.', state: 0 },
  { id: 4, label: 'Radio/muziek aan in de auto of thuis.', state: 0 },
  { id: 5, label: 'In de tuin werken zonder vermoeidheid.', state: 0 },
  { id: 6, label: 'Klusjes zonder dat mijn hoofd direct op slot raakt en in de hoofdpijn/stress schiet.', state: 0 },
  { id: 7, label: 'Praten/gesprekken voeren zonder dat de emoties/vermoeidheid/pijn me overvallen.', state: 0 },
  { id: 8, label: 'Bioscoop bezoeken.', state: 0 },
  { id: 9, label: 'Langere auto ritten volbrengen & rijden in het donker.', state: 0 },
];

const DEMO_QUESTIONS: Question[] = [
  { id: 1, stofje: 1, vraag: 'Heb je het idee dat je wat geleerd hebt op het water?' },
  { id: 2, stofje: 2, vraag: 'Heeft de surf sessie je zelfbeeld positief veranderd?' },
  { id: 3, stofje: 3, vraag: 'Kijk je na deze sessie uit naar de volgende sessie?' },
  { id: 4, stofje: 4, vraag: 'Gaf de warme douche en de lunch je een gevoel van voldoening?' },
];

@Injectable({ providedIn: 'root' })
export class DirectusService {
  private readonly inBrowser: boolean;
  private readonly storageKey = 'herstelkompas.treatments';

  constructor(
    private readonly http: HttpClient,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    this.inBrowser = isPlatformBrowser(platformId);
  }

  get directusUrl(): string {
    if (!this.inBrowser) return '';
    return (localStorage.getItem('herstelkompas.directusUrl') || '').replace(/\/$/, '');
  }

  get isConfigured(): boolean {
    return this.directusUrl.length > 0;
  }

  getActivities(): Observable<Activity[]> {
    if (!this.isConfigured || !this.inBrowser) return of(DEMO_ACTIVITIES);
    return this.request<Activity[]>('/items/activiteit?limit=100&fields=id,label,state').pipe(
      catchError(() => of(DEMO_ACTIVITIES)),
    );
  }

  getQuestions(): Observable<Question[]> {
    if (!this.isConfigured || !this.inBrowser) return of(DEMO_QUESTIONS);
    return this.request<Question[]>('/items/vraag?limit=100&fields=id,stofje,vraag').pipe(
      catchError(() => of(DEMO_QUESTIONS)),
    );
  }

  getTreatments(): Observable<Treatment[]> {
    if (!this.isConfigured || !this.inBrowser) return of(this.readLocalTreatments());
    return this.request<Treatment[]>('/items/behandeling?limit=100&sort=-datum&fields=*,scans.*').pipe(
      map((items) => items.map((item) => this.normalizeTreatment(item))),
      map((items) => this.mergeWithLocal(items)),
      catchError(() => of(this.readLocalTreatments())),
    );
  }

  getTreatment(id: string): Observable<Treatment | undefined> {
    const local = this.readLocalTreatments().find((item) => String(item.id) === id);
    if (!this.isConfigured || !this.inBrowser) return of(local);
    return this.request<Treatment>(`/items/behandeling/${encodeURIComponent(id)}?fields=*,scans.*,scans.scan_before.*,scans.scan_after.*`).pipe(
      map((item) => this.normalizeTreatment(item)),
      catchError(() => of(local)),
    );
  }

  saveBingo(activities: Activity[]): Observable<Treatment> {
    const today = this.today();
    const existing = this.readLocalTreatments().find((item) => item.datum.slice(0, 10) === today);
    const treatment: Treatment = {
      ...(existing ?? { id: `local-${today}`, datum: today }),
      datum: today,
      bingokaart: activities,
    };
    this.writeLocalTreatment(treatment);
    return this.saveRemoteTreatment(treatment, existing?.id);
  }

  saveQuestionnaire(answers: Treatment['vragenlijst']): Observable<Treatment> {
    const today = this.today();
    const existing = this.readLocalTreatments().find((item) => item.datum.slice(0, 10) === today);
    const treatment: Treatment = {
      ...(existing ?? { id: `local-${today}`, datum: today }),
      datum: today,
      vragenlijst: answers,
    };
    this.writeLocalTreatment(treatment);
    return this.saveRemoteTreatment(treatment, existing?.id);
  }

  saveScans(before: File, beforeDescription: string, after: File, afterDescription: string): Observable<ScanRecord> {
    if (!this.isConfigured || !this.inBrowser) {
      return of(this.saveScansLocally(beforeDescription, afterDescription));
    }

    const today = this.today();
    const existing = this.readLocalTreatments().find((item) => item.datum.slice(0, 10) === today);
    return this.ensureRemoteTreatment(existing?.id).pipe(
      switchMap((treatmentId) => this.upload(before).pipe(
        switchMap((beforeId) => this.upload(after).pipe(
          switchMap((afterId) => {
          const payload = {
            scan_before: beforeId,
            scan_before_desc: beforeDescription,
            scan_after: afterId,
            scan_after_desc: afterDescription,
            behandeling: treatmentId,
          };
          return this.http.post<DirectusResponse<ScanRecord>>(`${this.directusUrl}/items/scans`, payload).pipe(
            map((response) => {
              const record = response.data;
              const treatment: Treatment = {
                ...(existing ?? { id: treatmentId ?? `local-${today}`, datum: today }),
                id: treatmentId ?? existing?.id ?? `local-${today}`,
                datum: today,
                scans: [...(existing?.scans ?? []), record],
              };
              this.writeLocalTreatment(treatment);
              return record;
            }),
          );
          }),
        )),
      )),
      catchError(() => of(this.saveScansLocally(beforeDescription, afterDescription))),
    );
  }

  getAssetUrl(fileId: string | { id: string } | undefined): string | null {
    const id = typeof fileId === 'string' ? fileId : fileId?.id;
    return id && this.directusUrl ? `${this.directusUrl}/assets/${encodeURIComponent(id)}` : null;
  }

  private request<T>(path: string): Observable<T> {
    if (!this.isConfigured || !this.inBrowser) return of([] as T);
    return this.http.get<DirectusResponse<T>>(`${this.directusUrl}${path}`).pipe(map((response) => response.data));
  }

  private saveRemoteTreatment(treatment: Treatment, existingId?: number | string): Observable<Treatment> {
    if (!this.isConfigured || !this.inBrowser) return of(treatment);
    const payload = {
      datum: treatment.datum,
      omschrijving: treatment.omschrijving ?? '',
      ...(treatment.bingokaart ? { bingokaart: treatment.bingokaart } : {}),
      ...(treatment.vragenlijst ? { vragenlijst: treatment.vragenlijst } : {}),
    };
    const path = existingId && !String(existingId).startsWith('local-')
      ? `/items/behandeling/${encodeURIComponent(String(existingId))}`
      : '/items/behandeling';
    const request = existingId && !String(existingId).startsWith('local-')
      ? this.http.patch<DirectusResponse<Treatment>>(`${this.directusUrl}${path}`, payload)
      : this.http.post<DirectusResponse<Treatment>>(`${this.directusUrl}${path}`, payload);
    return request.pipe(
      map((response) => {
        const saved = this.normalizeTreatment(response.data);
        this.writeLocalTreatment(saved);
        return saved;
      }),
      catchError((error: HttpErrorResponse) => {
        console.warn('Directus could not save this treatment. The changes are stored on this device.', error.message);
        return of(treatment);
      }),
    );
  }

  private upload(file: File): Observable<string> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<DirectusResponse<{ id: string }>>(`${this.directusUrl}/files`, body).pipe(
      map((response) => response.data.id),
    );
  }

  private ensureRemoteTreatment(existingId?: number | string): Observable<number | string | undefined> {
    if (existingId && !String(existingId).startsWith('local-')) return of(existingId);
    return this.http.post<DirectusResponse<Treatment>>(`${this.directusUrl}/items/behandeling`, {
      datum: this.today(),
      omschrijving: '',
    }).pipe(
      map((response) => response.data.id),
      catchError(() => of(undefined)),
    );
  }

  private saveScansLocally(beforeDescription: string, afterDescription: string): ScanRecord {
    const today = this.today();
    const existing = this.readLocalTreatments().find((item) => item.datum.slice(0, 10) === today);
    const scan: ScanRecord = {
      id: `scan-${Date.now()}`,
      scan_before_desc: beforeDescription,
      scan_after_desc: afterDescription,
      datum: today,
    };
    this.writeLocalTreatment({
      ...(existing ?? { id: `local-${today}`, datum: today }),
      datum: today,
      scans: [...(existing?.scans ?? []), scan],
    });
    return scan;
  }

  private readLocalTreatments(): Treatment[] {
    if (!this.inBrowser) return [];
    try {
      return JSON.parse(localStorage.getItem(this.storageKey) || '[]') as Treatment[];
    } catch {
      return [];
    }
  }

  private writeLocalTreatment(treatment: Treatment): void {
    if (!this.inBrowser) return;
    const items = this.readLocalTreatments().filter((item) => String(item.id) !== String(treatment.id)
      && item.datum.slice(0, 10) !== treatment.datum.slice(0, 10));
    localStorage.setItem(this.storageKey, JSON.stringify([treatment, ...items]));
  }

  private mergeWithLocal(remote: Treatment[]): Treatment[] {
    const merged = new Map<string, Treatment>();
    for (const treatment of [...remote, ...this.readLocalTreatments()]) {
      const key = treatment.datum.slice(0, 10);
      const previous = merged.get(key);
      merged.set(key, {
        ...previous,
        ...treatment,
        bingokaart: treatment.bingokaart ?? previous?.bingokaart,
        vragenlijst: treatment.vragenlijst ?? previous?.vragenlijst,
        scans: treatment.scans ?? previous?.scans,
      });
    }
    return [...merged.values()].sort((a, b) => b.datum.localeCompare(a.datum));
  }

  private normalizeTreatment(item: Treatment): Treatment {
    return { ...item, datum: item.datum ?? new Date().toISOString() };
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
