import {
    buildProcedureFaqJsonLd,
    normalizeProcedureFaqLocale,
    type ProcedureFaqItem,
} from './faqModule';

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function buildProcedureFaqHtmlSnippet(input: {
    items: ProcedureFaqItem[];
    locale?: string | null;
    targetPagePath: string;
}): string {
    const locale = normalizeProcedureFaqLocale(input.locale);
    const schema = buildProcedureFaqJsonLd(input);
    const accordion = input.items
        .map(
            (item, index) =>
                `  <div class="faq-item">\n    <h3>\n      <button class="faq-trigger" type="button" aria-expanded="false" aria-controls="faq-panel-${index}" id="faq-trigger-${index}">\n        ${escapeHtml(item.question)}\n      </button>\n    </h3>\n    <div class="faq-panel" id="faq-panel-${index}" role="region" aria-labelledby="faq-trigger-${index}" hidden>\n      <p>${escapeHtml(item.answer)}</p>\n    </div>\n  </div>`
        )
        .join('\n');

    return `<section class="faq-block" lang="${locale}">\n${accordion}\n  <script type="application/ld+json">${JSON.stringify(schema)}</script>\n</section>`;
}

export function buildProcedureFaqVanillaJsExample(input: {
    items: ProcedureFaqItem[];
    locale?: string | null;
    targetPagePath: string;
}): string {
    return `const faqRoot = document.querySelector('[data-faq-root]');\nconst triggers = faqRoot?.querySelectorAll('.faq-trigger') ?? [];\n\ntriggers.forEach((trigger) => {\n  trigger.addEventListener('click', () => {\n    const isOpen = trigger.getAttribute('aria-expanded') === 'true';\n    const controls = trigger.getAttribute('aria-controls');\n    const panel = controls ? document.getElementById(controls) : null;\n\n    triggers.forEach((button) => {\n      button.setAttribute('aria-expanded', 'false');\n      const target = button.getAttribute('aria-controls');\n      const targetPanel = target ? document.getElementById(target) : null;\n      targetPanel?.setAttribute('hidden', '');\n    });\n\n    if (!isOpen && panel) {\n      trigger.setAttribute('aria-expanded', 'true');\n      panel.removeAttribute('hidden');\n    }\n  });\n});\n\n${buildProcedureFaqHtmlSnippet(input)}`;
}

export function buildProcedureFaqReactExample(input: {
    items: ProcedureFaqItem[];
    locale?: string | null;
    targetPagePath: string;
}): string {
    return `import ProcedureFaqAccordion from '@/components/faq/ProcedureFaqAccordion';\n\nconst items = ${JSON.stringify(input.items, null, 2)};\n\nexport default function ExampleFaqBlock() {\n  return (\n    <ProcedureFaqAccordion\n      items={items}\n      locale="${normalizeProcedureFaqLocale(input.locale)}"\n      targetPagePath="${input.targetPagePath}"\n      title="Procedure FAQs"\n      subtitle="SEO-ready FAQPage block"\n    />\n  );\n}`;
}
