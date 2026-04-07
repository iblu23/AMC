/**
 * @file src/design-system/primitives/Button/Button.stories.tsx
 */

import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
    title: 'Design System / Primitives / Button',
    component: Button,
    parameters: {
        docs: {
            description: {
                component: `
Accessible Button primitive. No routing or feature logic.

### Usage rules
- **Primary** — consultation CTA. One per visible viewport section.
- **Ghost** — secondary or cancel actions.
- **Danger** — destructive confirmations only (e.g. "Delete account").
- **Link** — inline text actions; prefer semantic \`<a>\` when navigating.

### Accessibility
Pass \`aria-label\` on icon-only buttons. \`isLoading\` automatically sets
\`aria-busy\` and \`aria-disabled\` and announces to screen readers via an
sr-only string.
        `,
            },
        },
    },
    argTypes: {
        variant: { options: ['primary', 'ghost', 'danger', 'link'], control: 'select' },
        size: { options: ['sm', 'md', 'lg', 'icon'], control: 'select' },
        isLoading: { control: 'boolean' },
        disabled: { control: 'boolean' },
        fullWidth: { control: 'boolean' },
    },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
    args: { variant: 'primary', children: 'Book a consultation' },
};

export const Ghost: Story = {
    args: { variant: 'ghost', children: 'Learn more' },
};

export const Danger: Story = {
    args: { variant: 'danger', children: 'Delete account' },
};

export const Loading: Story = {
    args: { isLoading: true, loadingLabel: 'Submitting…', children: 'Submit' },
};

export const FullWidth: Story = {
    args: { fullWidth: true, children: 'Book a consultation' },
};
