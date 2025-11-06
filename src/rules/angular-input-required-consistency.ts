import { ESLintUtils, TSESTree } from '@typescript-eslint/utils';

type MessageIds = 
  | 'requiredInputNeedsExclamation' 
  | 'exclamationNeedsRequiredInput'
  | 'requiresStrictNullChecks';

type MessageData = {
  propertyName: string;
};

export const angularInputRequiredConsistency = ESLintUtils.RuleCreator(
  (name) => `https://github.com/johannesvollmer/eslint-ts-angular-pedantic#${name}`
)<[], MessageIds>({
  name: 'angular-input-required-consistency',
  meta: {
    type: 'problem',
    docs: {
      description: 'Ensures @Input decorators with required:true have definite assignment assertion (!) and vice versa',
    },
    messages: {
      requiredInputNeedsExclamation: 'Property `{{propertyName}}` has @Input({ required: true }) but is missing the definite assignment assertion (!).',
      exclamationNeedsRequiredInput: 'Property `{{propertyName}}` has definite assignment assertion (!) but @Input is not marked as required.',
      requiresStrictNullChecks: 'Checking Angular Input consistency requires `strictNullChecks` to be enabled in tsconfig, and requires full type information (using the typescript parser for eslint).',
    },
    schema: [],
    fixable: 'code',
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context, false);
    
    // Check if we have parser services with a program
    if (!services || !services.program) {
      context.report({
        loc: { line: 1, column: 0 },
        messageId: 'requiresStrictNullChecks',
      });
      return {};
    }
    
    const compilerOptions = services.program.getCompilerOptions();
    const hasStrictNullChecks = (compilerOptions.strictNullChecks ?? false) || (compilerOptions.strict ?? false);
    
    if (!hasStrictNullChecks) {
      context.report({
        loc: { line: 1, column: 0 },
        messageId: 'requiresStrictNullChecks',
      });
      return {};
    }

    /**
     * Check if a decorator is an @Input decorator
     */
    function isInputDecorator(decorator: TSESTree.Decorator): boolean {
      const expression = decorator.expression;
      
      // Handle @Input() or @Input({ ... })
      if (expression.type === 'CallExpression') {
        const callee = expression.callee;
        if (callee.type === 'Identifier' && callee.name === 'Input') {
          return true;
        }
      }
      
      // Handle @Input without parentheses
      if (expression.type === 'Identifier' && expression.name === 'Input') {
        return true;
      }
      
      return false;
    }

    /**
     * Check if an @Input decorator has required: true
     */
    function isInputRequired(decorator: TSESTree.Decorator): boolean {
      const expression = decorator.expression;
      
      if (expression.type === 'CallExpression' && expression.arguments.length > 0) {
        const firstArg = expression.arguments[0];
        
        if (firstArg.type === 'ObjectExpression') {
          for (const prop of firstArg.properties) {
            if (prop.type === 'Property' && 
                prop.key.type === 'Identifier' && 
                prop.key.name === 'required' &&
                prop.value.type === 'Literal' &&
                prop.value.value === true) {
              return true;
            }
          }
        }
      }
      
      return false;
    }

    /**
     * Check if a property has a definite assignment assertion (!)
     */
    function hasDefiniteAssertionAssertion(node: TSESTree.PropertyDefinition): boolean {
      return node.definite === true;
    }

    return {
      PropertyDefinition(node: TSESTree.PropertyDefinition) {
        // Only check properties with decorators
        if (!node.decorators || node.decorators.length === 0) {
          return;
        }

        // Find @Input decorator
        const inputDecorator = node.decorators.find(isInputDecorator);
        if (!inputDecorator) {
          return;
        }

        const isRequired = isInputRequired(inputDecorator);
        const hasExclamation = hasDefiniteAssertionAssertion(node);
        const propertyName = node.key.type === 'Identifier' ? node.key.name : 'unknown';

        // Case 1: @Input({ required: true }) but no exclamation mark
        if (isRequired && !hasExclamation) {
          context.report({
            node,
            messageId: 'requiredInputNeedsExclamation',
            data: { propertyName } satisfies MessageData,
            fix(fixer) {
              // If property is optional (?), we cannot add ! - no autofix available
              if (node.optional) {
                return null;
              }
              
              // Find the position after the property name/type annotation to add '!'
              const sourceCode = context.sourceCode;
              
              // Find the colon position if there's a type annotation
              if (node.typeAnnotation) {
                const keyEnd = node.key.range[1];
                return fixer.insertTextAfterRange([keyEnd, keyEnd], '!');
              }
              
              return null;
            },
          });
        }
        
        // Case 2: Has exclamation mark but @Input is not required
        if (!isRequired && hasExclamation) {
          context.report({
            node,
            messageId: 'exclamationNeedsRequiredInput',
            data: { propertyName } satisfies MessageData,
            fix(fixer) {
              const expression = inputDecorator.expression;
              const sourceCode = context.sourceCode;
              
              // If @Input has no arguments, add { required: true }
              if (expression.type === 'Identifier') {
                return fixer.replaceText(inputDecorator, '@Input({ required: true })');
              }
              
              // If @Input() with empty args, add { required: true }
              if (expression.type === 'CallExpression' && expression.arguments.length === 0) {
                return fixer.replaceText(inputDecorator, '@Input({ required: true })');
              }
              
              // If @Input({ ... }) exists, add required: true to the object
              if (expression.type === 'CallExpression' && 
                  expression.arguments.length > 0 &&
                  expression.arguments[0].type === 'ObjectExpression') {
                const objectExpr = expression.arguments[0] as TSESTree.ObjectExpression;
                
                if (objectExpr.properties.length === 0) {
                  // Empty object, replace with { required: true }
                  return fixer.replaceText(objectExpr, '{ required: true }');
                } else {
                  // Add required: true as first property
                  const firstProp = objectExpr.properties[0];
                  return fixer.insertTextBefore(firstProp, 'required: true, ');
                }
              }
              
              return null;
            },
          });
        }
      },
    };
  },
});

export default angularInputRequiredConsistency;
