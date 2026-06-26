/**
 * ESLint rule to prevent new hardcoded AMC-specific literals from entering the codebase.
 * Phase 1 governance rule: flags literal occurrences of clinic-specific values that must be
 * extracted into tenant configuration in subsequent phases.
 */

const LITERALS = [
  'Art Medical Center',
  'artmedicalcenter.com',
  'artmedicalcenter.pl',
  'artmedicalcenter.de',
  'amc@artmedicalcenter.com',
  'admin@artmedicalcenter.com',
  '+48797702401',
  'Mariana Langiewicza',
  'Szczecin',
  'dr n. med. Artur Śliwiński',
  'pub-565505291ace4bbfb86082c8367bf66c.r2.dev',
  'cdn.artmedicalcenter.com',
];

const LITERAL_REGEX = new RegExp(LITERALS.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow hardcoded AMC-specific literals in application code',
      category: 'Possible Errors',
      recommended: true,
    },
    fixable: null,
    schema: [],
    messages: {
      noAmcLiteral:
        'Hardcoded AMC-specific literal "{{literal}}" found. Move this value to tenant.config.json or the appropriate database table.',
    },
  },

  create(context) {
    function checkLiteral(node, value) {
      if (typeof value !== 'string') return;
      LITERAL_REGEX.lastIndex = 0;
      let match;
      while ((match = LITERAL_REGEX.exec(value)) !== null) {
        context.report({
          node,
          messageId: 'noAmcLiteral',
          data: { literal: match[0] },
        });
      }
    }

    return {
      Literal(node) {
        checkLiteral(node, node.value);
      },
      TemplateElement(node) {
        checkLiteral(node, node.value.raw);
      },
      JSXText(node) {
        checkLiteral(node, node.value);
      },
    };
  },
};
