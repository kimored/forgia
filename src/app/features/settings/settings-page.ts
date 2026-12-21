import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { InstallService } from '../../core/platform/install.service';
import { StorageService } from '../../core/platform/storage.service';
import { BackupService } from '../../core/data/backup.service';
import { DEFAULT_WARMUP, SettingsService } from '../../core/data/settings.service';
import { PlanImportError, PlanService } from '../../core/data/plan.service';
import { Icon } from '../../shared/ui/icon';
import { NotificationService } from '../../core/platform/notification.service';
import { ExerciseLibraryService } from '../../core/data/exercise-library.service';
import { ProgramService } from '../../core/data/program.service';

@Component({
  selector: 'app-settings-page',
  imports: [DatePipe, DecimalPipe, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
  protected readonly install = inject(InstallService);
  protected readonly storage = inject(StorageService);
  protected readonly backup = inject(BackupService);
  protected readonly app = inject(SettingsService);
  private readonly programs = inject(ProgramService);
  protected readonly phases = computed(() => this.programs.program().phases);
  private readonly library = inject(ExerciseLibraryService);
  protected readonly unavailable = computed(() =>
    (this.app.settings().unavailableExercises ?? []).map((id) => {
      try {
        return { id, name: this.library.lookup(id).name };
      } catch {
        return { id, name: id };
      }
    }),
  );
  protected readonly phaseStarts = computed(() =>
    [...(this.app.settings().phaseStarts ?? [])]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((x) => ({ ...x, name: this.phases().find((p) => p.id === x.phaseId)?.name ?? x.phaseId })),
  );

  protected readonly warmupText = computed(() => (this.app.settings().warmup ?? DEFAULT_WARMUP).join('\n'));

  protected saveWarmup(text: string): void {
    void this.app.update({ warmup: text.split('\n').map((l) => l.trim()).filter(Boolean) });
  }

  protected restoreExercise(id: string): void {
    void this.app.update({ unavailableExercises: (this.app.settings().unavailableExercises ?? []).filter((x) => x !== id) });
  }

  protected removePhaseStart(date: string): void {
    void this.app.update({ phaseStarts: (this.app.settings().phaseStarts ?? []).filter((x) => x.date !== date) });
  }
  protected readonly notifications = inject(NotificationService);

  protected async toggleNotifications(on: boolean): Promise<void> {
    if (on && this.notifications.permission() !== 'granted') {
      const p = await this.notifications.request();
      if (p !== 'granted') return void this.app.update({ notifications: false });
    }
    await this.app.update({ notifications: on });
    if (on) void this.notifications.notify('Notifiche attive', 'Ti avviserò per i pasti e a fine recupero.', 'test');
  }
  protected readonly plans = inject(PlanService);
  protected readonly planMessage = signal<{ ok: boolean; text: string } | null>(null);
  protected readonly hasOtherPart = computed(() => this.plans.catalog().slots.some((s) => s.owner === 'other'));

  protected async importPlan(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const doc = await this.plans.importFile(file);
      this.planMessage.set({ ok: true, text: 'Piano caricato: ' + doc.meta.title });
    } catch (e) {
      const errors = e instanceof PlanImportError ? e.errors : [String(e)];
      this.planMessage.set({ ok: false, text: errors.slice(0, 3).join(' ') });
    }
  }

  protected async useExample(): Promise<void> {
    if (!confirm('Tornare al piano di esempio? Il piano attuale verrà sostituito (esportalo prima se ti serve).')) return;
    await this.plans.useExample();
    this.planMessage.set({ ok: true, text: 'Piano di esempio attivo.' });
  }

  protected setAlertDays(value: string): void {
    const n = parseInt(value, 10);
    if (n >= 1 && n <= 30) void this.app.update({ alertDays: n });
  }

  protected readonly importMessage = signal<{ ok: boolean; text: string } | null>(null);

  protected async onImport(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!confirm('Importare il backup? I dati attuali su questo dispositivo verranno sostituiti.')) return;
    try {
      await this.backup.restore(file);
      this.importMessage.set({ ok: true, text: 'Backup importato. Ricarico…' });
      setTimeout(() => location.reload(), 600);
    } catch (e) {
      this.importMessage.set({ ok: false, text: (e as Error).message });
    }
  }
}
