import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ProgressStore } from '../../core/data/progress.store';
import type { PhotoEntry } from '../../core/data/db';
import { daysBetween, today, type IsoDate } from '../../core/domain/dates';

type Pose = PhotoEntry['pose'];
const POSES: { id: Pose; label: string }[] = [
  { id: 'fronte', label: 'Fronte' },
  { id: 'profilo', label: 'Profilo' },
  { id: 'schiena', label: 'Schiena' },
];
const EVERY_DAYS = 28;

/** Foto di confronto ogni 4 settimane: fronte, profilo, schiena; prima e ultima affiancate. */
@Component({
  selector: 'app-photos-card',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card photos">
      <h2>Foto di confronto</h2>
      @if (due()) {
        <p class="tip">📸 {{ due() }}</p>
      }
      <p class="muted small">Stessa luce, stessa posa, ogni 4 settimane. Le foto restano solo sul telefono (e nel backup).</p>

      <div class="add">
        @for (p of poses; track p.id) {
          <label class="btn">
            📷 {{ p.label }}
            <input type="file" accept="image/*" hidden (change)="add(p.id, $any($event.target))" />
          </label>
        }
      </div>
      @if (busy()) { <p class="muted small">Salvo la foto…</p> }

      @if (dates().length) {
        <div class="cmp-head">
          <label>Da <select (change)="from.set($any($event.target).value)">
            @for (d of dates(); track d) { <option [value]="d" [selected]="d === fromDate()">{{ d | date: 'd MMM y' }}</option> }
          </select></label>
          <label>A <select (change)="to.set($any($event.target).value)">
            @for (d of dates(); track d) { <option [value]="d" [selected]="d === toDate()">{{ d | date: 'd MMM y' }}</option> }
          </select></label>
        </div>
        @for (p of poses; track p.id) {
          @let a = photo(fromDate(), p.id);
          @let b = photo(toDate(), p.id);
          @if (a || b) {
            <h3>{{ p.label }}</h3>
            <div class="pair">
              @for (x of [a, b]; track $index) {
                <figure>
                  @if (x) {
                    <img [src]="x.dataUrl" [alt]="p.label + ' del ' + x.date" />
                    <figcaption>
                      {{ x.date | date: 'd MMM' }}
                      <button type="button" class="del" aria-label="Elimina foto" (click)="remove(x)">🗑</button>
                    </figcaption>
                  } @else {
                    <div class="empty muted small">nessuna foto</div>
                  }
                </figure>
              }
            </div>
          }
        }
      }
    </section>
  `,
  styles: `
    .photos { display: grid; gap: 10px; }
    h2, h3 { margin: 0; }
    h3 { font-size: 0.9rem; }
    .small { font-size: 0.8rem; margin: 0; }
    .tip { margin: 0; padding: 8px 10px; border-radius: 10px; background: var(--surface-2); font-size: 0.88rem; }
    .add { display: flex; flex-wrap: wrap; gap: 6px; }
    .add .btn { cursor: pointer; }
    .cmp-head { display: flex; gap: 8px; flex-wrap: wrap; }
    .cmp-head label { display: grid; gap: 2px; font-size: 0.72rem; color: var(--text-2); font-weight: 700; flex: 1 1 120px; }
    select { min-height: 38px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface-2); color: var(--text); padding: 0 8px; }
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    figure { margin: 0; display: grid; gap: 4px; }
    img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 10px; background: var(--surface-2); }
    .empty { aspect-ratio: 3 / 4; display: grid; place-items: center; border: 1px dashed var(--border); border-radius: 10px; }
    figcaption { display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; color: var(--text-2); }
    .del { border: 0; background: none; color: var(--text-2); min-height: 28px; }
  `,
})
export class PhotosCard {
  private readonly store = inject(ProgressStore);
  protected readonly poses = POSES;
  protected readonly busy = signal(false);
  protected readonly from = signal<IsoDate | null>(null);
  protected readonly to = signal<IsoDate | null>(null);

  protected readonly dates = computed(() => [...new Set(this.store.photos().map((p) => p.date))].sort());
  protected readonly fromDate = computed(() => this.from() ?? this.dates()[0]);
  protected readonly toDate = computed(() => this.to() ?? this.dates().at(-1)!);

  protected readonly due = computed(() => {
    const last = this.dates().at(-1);
    if (!last) return 'Fai le prime foto di partenza: fronte, profilo e schiena.';
    const days = daysBetween(last, today());
    return days >= EVERY_DAYS ? `Sono passate ${Math.floor(days / 7)} settimane dalle ultime foto: è ora di rifarle.` : '';
  });

  protected photo(date: IsoDate | undefined, pose: Pose): PhotoEntry | undefined {
    return this.store.photos().find((p) => p.date === date && p.pose === pose);
  }

  protected async add(pose: Pose, input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.busy.set(true);
    try {
      const dataUrl = await shrink(file);
      await this.store.savePhoto({ date: today(), pose, dataUrl });
      this.to.set(null);
    } finally {
      this.busy.set(false);
    }
  }

  protected remove(p: PhotoEntry): void {
    if (p.id !== undefined && confirm('Eliminare questa foto?')) void this.store.deletePhoto(p.id);
  }
}

/** Foto ridotta (lato lungo 1000 px, JPEG): leggera da tenere e da mettere nel backup. */
async function shrink(file: File, max = 1000): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.78);
}
