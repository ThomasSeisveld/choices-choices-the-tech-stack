import { CommonModule, registerLocaleData } from '@angular/common';
import localeNl from '@angular/common/locales/nl';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DirectusService } from './directus.service';

registerLocaleData(localeNl);

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly directus = inject(DirectusService);
  menuOpen = false;
  settingsOpen = false;
  directusUrl = this.directus.directusUrl;
  savedMessage = '';

  saveDirectusUrl(): void {
    if (typeof localStorage === 'undefined') return;
    const url = this.directusUrl.trim().replace(/\/$/, '');
    if (url) localStorage.setItem('herstelkompas.directusUrl', url);
    else localStorage.removeItem('herstelkompas.directusUrl');
    this.directusUrl = url;
    this.savedMessage = url ? 'Directus URL bewaard. Vernieuw een pagina om gegevens op te halen.' : 'Demo-modus ingeschakeld.';
  }
}
