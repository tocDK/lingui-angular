# Contributing to @tocdk/lingui-angular

Thanks for your interest. This is a personal library, but PRs are welcome.

## Setup

```bash
git clone https://github.com/tocDK/lingui-angular.git
cd lingui-angular
npm install      # installs deps; skips prepare in CI
```

## Common commands

| Command | What it does |
|---|---|
| `npm test` | Run all 44 tests |
| `npm run test:watch` | Watch mode |
| `npm run lint` | ESLint check |
| `npm run build:lib` | Build library + compile extractor to `dist/` |
| `npm run build:demo` | Build the kitchen-sink demo |
| `npm run extract` | Extract translations (needs compiled catalogs) |
| `npm run extract:check` | CI gate — fails if catalogs are out of date |

## Branch convention

```
toc/<phase|topic>-<short-description>
```

Examples: `toc/p8-docs`, `toc/fix-plural-edge-case`.

PRs go against `main`. One concern per commit; use [Conventional Commits](https://www.conventionalcommits.org/) prefixes (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`).

## Adding a feature

1. Write the failing test first.
2. Implement the feature.
3. Run `npm test` and `npm run lint` — both must pass.
4. If you added a template-extraction case, run `npm run extract` and commit the updated `.po` files.
5. Open a PR with a clear description of the problem it solves.

## Committed build output

`dist/lingui-angular/` is committed even though `dist/` is gitignored, because installs with `CI` set skip the build. If you change the library, its `package.json` or the Angular version, run `npm run build:lib` and commit the result with `git add -f dist/lingui-angular`. `npm run check:dist`, run right after the build, fails if the committed files differ from it.

## Semgrep suppressions in the docs content

Many lines in `projects/kitchen-sink/src/app/content/*.content.ts` end with an empty interpolation:

```ts
${'' /* nosemgrep: rules.javascript.lang.correctness.missing-template-string-indicator -- … */}
```

This is not dead code, so don't remove it. The docs samples contain literal `{…}` (Angular bindings, ICU placeholders, code), which Semgrep's `missing-template-string-indicator` rule mistakes for a forgotten `$`. Semgrep splits a template literal at each escaped backtick and reports the later fragments on their own lines, where the `// nosemgrep` comment above `markdown:` doesn't apply. A plain comment inside the literal would show up on the docs page, but one inside `${'' /* … */}` renders as nothing.

CI doesn't run Semgrep, so it won't catch a removed suppression. If you add a sample that gets flagged, put the same suffix on the reported line.

## Versioning

This library follows [Keep a Changelog](https://keepachangelog.com/) and [Semantic Versioning](https://semver.org/).
