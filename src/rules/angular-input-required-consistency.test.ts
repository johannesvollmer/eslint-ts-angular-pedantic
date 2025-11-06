import path from 'path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import rule from './angular-input-required-consistency';

// Configure RuleTester afterAll for Jest compatibility
RuleTester.afterAll = afterAll;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: parser as any,
    parserOptions: {
      projectService: {
        allowDefaultProject: ['*.ts*'],
        maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING: 100,
      },
      tsconfigRootDir: path.join(__dirname, '../..'),
    },
  },
} as any);

describe('angular-input-required-consistency', () => {
  ruleTester.run('angular-input-required-consistency', rule, {
    valid: [
      // Valid: @Input({ required: true }) with exclamation mark
      {
        code: `
          class MyComponent {
            @Input({ required: true }) myProp!: string;
          }
        `,
        filename: 'valid1.ts',
      },
      // Valid: @Input() without required and without exclamation mark
      {
        code: `
          class MyComponent {
            @Input() myProp: string = '';
          }
        `,
        filename: 'valid2.ts',
      },
      // Valid: @Input without required and without exclamation mark
      {
        code: `
          class MyComponent {
            @Input() myProp?: string;
          }
        `,
        filename: 'valid3.ts',
      },
      // Valid: @Input with other options and required: true with exclamation mark
      {
        code: `
          class MyComponent {
            @Input({ required: true, alias: 'prop' }) myProp!: string;
          }
        `,
        filename: 'valid4.ts',
      },
      // Valid: Property without @Input decorator
      {
        code: `
          class MyComponent {
            myProp!: string;
          }
        `,
        filename: 'valid5.ts',
      },
      // Valid: @Input({ required: false }) without exclamation mark
      {
        code: `
          class MyComponent {
            @Input({ required: false }) myProp?: string;
          }
        `,
        filename: 'valid6.ts',
      },
      // Valid: Multiple inputs correctly configured
      {
        code: `
          class MyComponent {
            @Input({ required: true }) prop1!: string;
            @Input() prop2?: string;
            @Input({ required: true }) prop3!: number;
          }
        `,
        filename: 'valid7.ts',
      },
    ],
    invalid: [
      // Invalid: @Input({ required: true }) without exclamation mark
      {
        code: `
          class MyComponent {
            @Input({ required: true }) myProp: string;
          }
        `,
        filename: 'invalid1.ts',
        errors: [
          {
            messageId: 'requiredInputNeedsExclamation',
            data: { propertyName: 'myProp' },
          },
        ],
        output: `
          class MyComponent {
            @Input({ required: true }) myProp!: string;
          }
        `,
      },
      // Invalid: @Input() with exclamation mark but not required
      {
        code: `
          class MyComponent {
            @Input() myProp!: string;
          }
        `,
        filename: 'invalid2.ts',
        errors: [
          {
            messageId: 'exclamationNeedsRequiredInput',
            data: { propertyName: 'myProp' },
          },
        ],
        output: `
          class MyComponent {
            @Input({ required: true }) myProp!: string;
          }
        `,
      },
      // Invalid: @Input with exclamation mark but not required
      {
        code: `
          class MyComponent {
            @Input myProp!: string;
          }
        `,
        filename: 'invalid3.ts',
        errors: [
          {
            messageId: 'exclamationNeedsRequiredInput',
            data: { propertyName: 'myProp' },
          },
        ],
        output: `
          class MyComponent {
            @Input({ required: true }) myProp!: string;
          }
        `,
      },
      // Invalid: @Input({ alias: 'prop' }) with exclamation mark but not required
      {
        code: `
          class MyComponent {
            @Input({ alias: 'prop' }) myProp!: string;
          }
        `,
        filename: 'invalid4.ts',
        errors: [
          {
            messageId: 'exclamationNeedsRequiredInput',
            data: { propertyName: 'myProp' },
          },
        ],
        output: `
          class MyComponent {
            @Input({ required: true, alias: 'prop' }) myProp!: string;
          }
        `,
      },
      // Invalid: @Input({}) with exclamation mark but not required
      {
        code: `
          class MyComponent {
            @Input({}) myProp!: string;
          }
        `,
        filename: 'invalid5.ts',
        errors: [
          {
            messageId: 'exclamationNeedsRequiredInput',
            data: { propertyName: 'myProp' },
          },
        ],
        output: `
          class MyComponent {
            @Input({ required: true }) myProp!: string;
          }
        `,
      },
      // Invalid: Multiple issues in one component
      {
        code: `
          class MyComponent {
            @Input({ required: true }) prop1: string;
            @Input() prop2!: string;
          }
        `,
        filename: 'invalid6.ts',
        errors: [
          {
            messageId: 'requiredInputNeedsExclamation',
            data: { propertyName: 'prop1' },
          },
          {
            messageId: 'exclamationNeedsRequiredInput',
            data: { propertyName: 'prop2' },
          },
        ],
        output: `
          class MyComponent {
            @Input({ required: true }) prop1!: string;
            @Input({ required: true }) prop2!: string;
          }
        `,
      },
      // Invalid: @Input({ required: true }) with optional type annotation - no autofix
      {
        code: `
          class MyComponent {
            @Input({ required: true }) myProp?: string;
          }
        `,
        filename: 'invalid7.ts',
        errors: [
          {
            messageId: 'requiredInputNeedsExclamation',
            data: { propertyName: 'myProp' },
          },
        ],
        // No output because we can't convert ? to ! automatically
      },
    ],
  });
});
