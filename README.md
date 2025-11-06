# eslint-ts-angular-pedantic

ESLint rule for Angular with TypeScript that ensures consistency between `@Input()` decorator declarations and TypeScript definite assignment assertions.

## Installation

```bash
npm install --save-dev eslint-ts-angular-pedantic
```

## Requirements

- ESLint 8.x
- TypeScript 5.x
- @typescript-eslint/parser 8.x
- `strictNullChecks` enabled in tsconfig.json

## Usage

Add the plugin to your ESLint configuration file (e.g., `eslint.config.js` for flat config):

```javascript
import eslintParser from '@typescript-eslint/parser';
import plugin from 'eslint-ts-angular-pedantic';

export default [
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: eslintParser,
      parserOptions: {
        project: './tsconfig.json',
      },
    },
    plugins: {
      'angular': plugin,
    },
    rules: {
      'angular/angular-input-required-consistency': 'error',
    },
  },
];
```

For legacy `.eslintrc` format:

```json
{
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "project": "./tsconfig.json"
  },
  "plugins": ["eslint-ts-angular-pedantic"],
  "rules": {
    "eslint-ts-angular-pedantic/angular-input-required-consistency": "error"
  }
}
```

## What it detects

This rule enforces consistency between Angular `@Input()` decorators and TypeScript definite assignment assertions (`!`):

### Rule 1: Required inputs must have definite assignment assertion

If an `@Input` has `required: true`, the property must use the definite assignment assertion (`!`).

```typescript
// ❌ Bad - required input without !
class MyComponent {
  @Input({ required: true }) myProp: string;
}

// ✅ Good - required input with !
class MyComponent {
  @Input({ required: true }) myProp!: string;
}
```

### Rule 2: Definite assignment assertion requires required input

If a property has the definite assignment assertion (`!`), the `@Input` must be marked as `required: true`.

```typescript
// ❌ Bad - definite assertion without required
class MyComponent {
  @Input() myProp!: string;
}

// ✅ Good - definite assertion with required
class MyComponent {
  @Input({ required: true }) myProp!: string;
}
```

### Optional inputs

Optional inputs should use optional chaining (`?`) or provide default values, without the definite assignment assertion:

```typescript
// ✅ Good - optional input with optional chaining
class MyComponent {
  @Input() myProp?: string;
}

// ✅ Good - optional input with default value
class MyComponent {
  @Input() myProp: string = '';
}

// ✅ Good - optional input explicitly marked as not required
class MyComponent {
  @Input({ required: false }) myProp?: string;
}
```

## Auto-Fix

The rule supports auto-fix in specific cases:

- **Adds `!` when `@Input({ required: true })` is present** - Automatically adds the definite assignment assertion to match the required input

**Note:** Auto-fix is **not available** in the following cases:
- When converting from optional (`?`) to required (`!`) - requires manual intervention to ensure the property is always provided
- When a property has `!` but `@Input` is not required - both solutions are valid (remove `!` or add `required: true`), so the developer must decide which is appropriate

## Why use this rule?

- **Type Safety**: Ensures Angular's runtime requirements match TypeScript's compile-time expectations
- **Prevents Runtime Errors**: Catches missing required inputs at lint time
- **Code Clarity**: Makes it immediately clear which inputs are required vs optional
- **Best Practices**: Enforces consistent patterns across your Angular codebase

## License

ISC

