import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { LinguiService, TPipe, TDirective } from '@tocdk/lingui-angular';

@Component({
  selector: 'app-example-basic',
  standalone: true,
  imports: [TPipe, TDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
  template: `
    <p>
      LinguiService.t(): <strong>{{ greeting() }}</strong>
    </p>
    <h3>{{ 'Welcome' | t }}</h3>
    <button [t]="'About'"></button>
  `,
})
export class BasicExample {
  private readonly lingui = inject(LinguiService);
  protected greeting = this.lingui.t$('Hello');
}
