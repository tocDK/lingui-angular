import {
  Component,
  computed,
  inject,
  OnDestroy,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { LinguiService } from '@tocdk/lingui-angular';

@Component({
  selector: 'app-example-cd',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
  template: `
    <p>Signal-driven change detection — updates every second without zone.js:</p>
    <p>{{ message() }}</p>
    <p>
      <em>Locale: {{ lingui.locale() }}</em>
    </p>
  `,
})
export class CdExample implements OnDestroy {
  protected readonly lingui = inject(LinguiService);
  protected n = signal(0);
  protected message = computed(() => {
    this.lingui.locale(); // reactive dep so message re-evaluates on locale change
    return this.lingui.i18n._('Tick: {n}', { n: this.n() });
  });

  private readonly timer = setInterval(() => this.n.update((v) => v + 1), 1000);

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }
}
