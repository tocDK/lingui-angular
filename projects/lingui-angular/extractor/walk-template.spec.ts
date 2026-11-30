import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { walkTemplate } from './walk-template';

const fixturesDir = join(__dirname, 'fixtures');

describe('walkTemplate — basic.html', () => {
  it('produces shims matching basic.expected.ts', () => {
    const source = readFileSync(join(fixturesDir, 'basic.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'basic.expected.ts'), 'utf8');
    const result = walkTemplate(source, 'basic.html');
    expect(result.emit()).toBe(expected);
    expect(result.warnings).toEqual([]);
  });
});

describe('walkTemplate — params.html', () => {
  it('extracts $context / $id; ignores placeholder values', () => {
    const source = readFileSync(join(fixturesDir, 'params.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'params.expected.ts'), 'utf8');
    const result = walkTemplate(source, 'params.html');
    expect(result.emit()).toBe(expected);
    expect(result.warnings).toEqual([]);
  });
});

describe('walkTemplate — plural.html', () => {
  it('extracts | tPlural rules', () => {
    const source = readFileSync(join(fixturesDir, 'plural.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'plural.expected.ts'), 'utf8');
    expect(walkTemplate(source, 'plural.html').emit()).toBe(expected);
  });
});

describe('walkTemplate — select.html', () => {
  it('extracts | tSelect rules', () => {
    const source = readFileSync(join(fixturesDir, 'select.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'select.expected.ts'), 'utf8');
    expect(walkTemplate(source, 'select.html').emit()).toBe(expected);
  });
});

describe('walkTemplate — invalid.html', () => {
  it('warns and emits no shim calls for the bad patterns', () => {
    const source = readFileSync(join(fixturesDir, 'invalid.html'), 'utf8');
    const expected = JSON.parse(
      readFileSync(join(fixturesDir, 'invalid.expected.warnings.json'), 'utf8'),
    );
    const result = walkTemplate(source, 'invalid.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings).toEqual(expected);
  });
});

describe('walkTemplate — context.html', () => {
  it('extracts $context per-call', () => {
    const source = readFileSync(join(fixturesDir, 'context.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'context.expected.ts'), 'utf8');
    expect(walkTemplate(source, 'context.html').emit()).toBe(expected);
  });
});

describe('walkTemplate — directive.html', () => {
  it('extracts [t] literal bindings', () => {
    const source = readFileSync(join(fixturesDir, 'directive.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'directive.expected.ts'), 'utf8');
    expect(walkTemplate(source, 'directive.html').emit()).toBe(expected);
  });
});

describe('walkTemplate — edge cases', () => {
  it('warns when tPlural rules arg is not a literal object', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `<p>{{ count | tPlural: someVar }}</p>\n`;
    const result = walkTemplate(source, 'test.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings[0]?.reason).toBe('tPlural needs a literal rules object');
  });

  it('warns when tPlural is missing the "other" rule', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `<p>{{ count | tPlural: { one: '# item' } }}</p>\n`;
    const result = walkTemplate(source, 'test.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings[0]?.reason).toBe('tPlural requires an "other" rule');
  });

  it('warns when tPlural has non-literal rule values', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const result = walkTemplate(`<p>{{ count | tPlural: { one: computed(), other: '# items' } }}</p>`, 'mixed.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings.length).toBe(1);
    expect(result.warnings[0].reason).toMatch(/string literals/);
  });

  it('warns when tSelect is missing the "other" branch', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const result = walkTemplate(`<p>{{ status | tSelect: { active: 'On' } }}</p>`, 'sel-missing.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings.length).toBe(1);
    expect(result.warnings[0].reason).toMatch(/other/);
  });

  it('warns when tSelect rules arg is not a literal object', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `<p>{{ status | tSelect: someVar }}</p>\n`;
    const result = walkTemplate(source, 'test.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings[0]?.reason).toBe('tSelect needs a literal rules object');
  });

  it('warns when $context is a non-literal expression', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `<p>{{ 'Open' | t: { $context: someVar } }}</p>\n`;
    const result = walkTemplate(source, 'test.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings[0]?.reason).toBe('t pipe options arg has non-literal entries');
  });

  it('handles templates with no translatable content', () => {
    const source = `<div><p>plain text</p></div>\n`;
    const result = walkTemplate(source, 'test.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings).toEqual([]);
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    expect(result.emit()).toBe(`import { plural, select, t } from '@lingui/core/macro';\n`);
  });

  it('throws on malformed template with parse errors', () => {
    const source = `<unclosed`;
    expect(() => walkTemplate(source, 'bad.html')).toThrow(/Template parse failed/);
  });
});

describe('walkTemplate — apostrophes.html', () => {
  it('emits valid JS for strings containing apostrophes', () => {
    const source = readFileSync(join(fixturesDir, 'apostrophes.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'apostrophes.expected.ts'), 'utf8');
    const result = walkTemplate(source, 'apostrophes.html');
    expect(result.emit()).toBe(expected);
    expect(result.warnings).toEqual([]);
  });
});

describe('walkTemplate — control-flow.html', () => {
  it('recurses into @if / @for / @switch blocks', () => {
    const source = readFileSync(join(fixturesDir, 'control-flow.html'), 'utf8');
    const expected = readFileSync(join(fixturesDir, 'control-flow.expected.ts'), 'utf8');
    const result = walkTemplate(source, 'control-flow.html');
    expect(result.emit()).toBe(expected);
    expect(result.warnings).toEqual([]);
  });
});

describe('walkTemplate — bound-attribute pipe form', () => {
  it('extracts t pipe from bound attribute [label]', () => {
    const source = `<p-button [label]="'Log in' | t" />`;
    const { calls, warnings } = walkTemplate(source, 'test.html');
    expect(warnings).toEqual([]);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ kind: 't', message: 'Log in' });
  });

  it('extracts t pipe from [attr.title]', () => {
    const source = `<span [attr.title]="'Required field' | t">*</span>`;
    const { calls, warnings } = walkTemplate(source, 'test.html');
    expect(warnings).toEqual([]);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ kind: 't', message: 'Required field' });
  });

  it('extracts t pipe from [attr.aria-label]', () => {
    const source = `<button [attr.aria-label]="'Dismiss error' | t"></button>`;
    const { calls, warnings } = walkTemplate(source, 'test.html');
    expect(warnings).toEqual([]);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ kind: 't', message: 'Dismiss error' });
  });

  it('warns when bound-attribute t pipe receives non-literal', () => {
    const source = `<p-button [label]="someSignal() | t" />`;
    const { calls, warnings } = walkTemplate(source, 'test.html');
    expect(calls).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].reason).toMatch(/string literal/i);
  });

  it('still extracts from [t] directive form (no regression)', () => {
    const source = `<button [t]="'Sign in'"></button>`;
    const { calls, warnings } = walkTemplate(source, 'test.html');
    expect(warnings).toEqual([]);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ kind: 't', message: 'Sign in' });
  });

  it('extracts t pipe from multiple bound attributes on same element', () => {
    const source = `<p-button [label]="'Save' | t" [attr.title]="'Save changes' | t" />`;
    const { calls, warnings } = walkTemplate(source, 'test.html');
    expect(warnings).toEqual([]);
    expect(calls).toHaveLength(2);
    expect(calls.map((c) => c.message).sort()).toEqual(['Save', 'Save changes']);
  });

  it('does not warn or extract for a bound attribute with no t pipe', () => {
    const source = `<p-button [label]="someSignal()" />`;
    const { calls, warnings } = walkTemplate(source, 'test.html');
    expect(calls).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('extracts t pipe even when nested inside another pipe like uppercase', () => {
    const source = `<p-button [label]="'Save' | t | uppercase" />`;
    const { calls } = walkTemplate(source, 'test.html');
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ kind: 't', message: 'Save' });
  });
});

describe('walkTemplate — chained pipes', () => {
  it("silently skips {{ 'X' | t | uppercase }} (outermost is not t)", () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const result = walkTemplate(`<p>{{ 'X' | t | uppercase }}</p>`, 'chain1.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('warns on {{ x | uppercase | t }} (outermost t with non-literal exp)', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const result = walkTemplate(`<p>{{ x | uppercase | t }}</p>`, 'chain2.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings.length).toBe(1);
    expect(result.warnings[0].reason).toMatch(/string literal/);
  });
});

describe('walkTemplate — bound-attribute complex expressions', () => {
  // The bound-attribute walker recurses through every expression shape it may
  // encounter (conditionals, binaries, arrays, maps, calls, member reads, …).
  // Angular's parser doesn't allow a `t` pipe nested inside these sub-expressions,
  // so the correct behaviour is to traverse them safely and neither extract nor
  // warn. These guard against the walker false-positiving on ordinary bindings.
  it.each([
    ['conditional', `<div [x]="cond ? 'A' : 'B'"></div>`],
    ['binary', `<div [x]="a + b"></div>`],
    ['prefix-not', `<div [x]="!flag"></div>`],
    ['non-null assert', `<div [x]="val!"></div>`],
    ['literal array', `<div [x]="[a, b]"></div>`],
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    ['literal map', `<div [x]="{ k: v, j: w }"></div>`],
    ['call', `<div [x]="fn(a, b)"></div>`],
    ['property read', `<div [x]="obj.prop.deep"></div>`],
    ['keyed read', `<div [x]="obj[key]"></div>`],
    ['safe property read', `<div [x]="obj?.prop"></div>`],
    ['safe call', `<div [x]="obj?.fn(a)"></div>`],
    ['safe keyed read', `<div [x]="obj?.[key]"></div>`],
  ])('traverses a %s binding without extracting or warning', (_label, source) => {
    const result = walkTemplate(source, 'complex.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('ignores a bare interpolation expression that is not a pipe', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const result = walkTemplate(`<p>{{ userName }}</p>`, 'bare.html');
    expect(result.calls).toEqual([]);
    expect(result.warnings).toEqual([]);
  });
});

describe('walkTemplate — control-flow sub-blocks', () => {
  it('recurses into a @for @empty block', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `@for (i of items; track i) { <p>{{ 'Row' | t }}</p> } @empty { <p>{{ 'None' | t }}</p> }`;
    const { calls, warnings } = walkTemplate(source, 'for-empty.html');
    expect(warnings).toEqual([]);
    expect(calls.map((c) => c.message).sort()).toEqual(['None', 'Row']);
  });

  it('recurses into @defer / @placeholder / @loading / @error blocks', () => {
    const source =
      // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
      `@defer { <p>{{ 'Main' | t }}</p> } ` +
      // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
      `@placeholder { <p>{{ 'Placeholder' | t }}</p> } ` +
      // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
      `@loading { <p>{{ 'Loading' | t }}</p> } ` +
      // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
      `@error { <p>{{ 'Error' | t }}</p> }`;
    const { calls, warnings } = walkTemplate(source, 'defer.html');
    expect(warnings).toEqual([]);
    expect(calls.map((c) => c.message).sort()).toEqual(['Error', 'Loading', 'Main', 'Placeholder']);
  });
});

describe('walkTemplate — object-spread keys (Angular 21+ literal-map AST)', () => {
  it('warns when a tPlural rules map contains a spread key', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `<p>{{ count | tPlural: { ...base, other: '# items' } }}</p>`;
    const { calls, warnings } = walkTemplate(source, 'plural-spread.html');
    expect(calls).toEqual([]);
    expect(warnings.length).toBe(1);
    expect(warnings[0].reason).toMatch(/string literals/);
  });

  it('skips a spread key in a t options map but still extracts $context / $id', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `<p>{{ 'Hi' | t: { ...opts, $context: 'greeting', $id: 'greet.id' } }}</p>`;
    const { calls, warnings } = walkTemplate(source, 'opt-spread.html');
    expect(warnings).toEqual([]);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ kind: 't', message: 'Hi', context: 'greeting', id: 'greet.id' });
  });
});

describe('walkTemplate — tSelect shim emit', () => {
  it('emits a select() shim call for a valid | tSelect', () => {
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    const source = `<p>{{ status | tSelect: { active: 'On', other: 'Off' } }}</p>`;
    const out = walkTemplate(source, 'select-emit.html').emit();
    // nosemgrep: missing-template-string-indicator -- {…} is Angular/ICU template syntax or sample code, not a missing `$`
    expect(out).toContain(`void select('', { active: "On", other: "Off" });`);
  });
});
