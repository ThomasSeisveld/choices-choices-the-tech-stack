export interface Activity {
  id: number | string;
  label: string;
  state: number;
}

export interface Question {
  id?: number | string;
  stofje: number;
  vraag: string;
}

export interface QuestionnaireAnswer {
  vraag: string;
  stofje: number;
  antwoord: number;
  label: string;
}

export interface ScanRecord {
  id: number | string;
  scan_before?: string | { id: string };
  scan_before_desc: string;
  scan_after?: string | { id: string };
  scan_after_desc: string;
  datum?: string;
}

export interface Treatment {
  id: number | string;
  datum: string;
  omschrijving?: string;
  bingokaart?: Activity[];
  vragenlijst?: QuestionnaireAnswer[];
  scans?: ScanRecord[];
}

export interface DirectusResponse<T> {
  data: T;
}
