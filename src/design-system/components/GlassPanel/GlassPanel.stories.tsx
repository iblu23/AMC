/**
 * @file src/design-system/components/GlassPanel/GlassPanel.stories.tsx
 * @description Storybook CSF3 stories for GlassPanel.
 *
 * Covers:
 *  - All elevation variants
 *  - Decorations on/off
 *  - Semantic landmark usage
 *  - Accessible + interactive behaviour
 */

import type { Meta, StoryObj } from '@storybook/react';
import { GlassPanel } from './GlassPanel';

const meta: Meta<typeof GlassPanel> = {
    title: 'Design System / Components / GlassPanel',
    component: GlassPanel,
    parameters: {
        layout: 'centered',
        docs: {
            description: {
                component: `
**GlassPanel** implements the AMC 5-layer glassmorphism model from \`DESIGN.md\`.

### Token authority
- \`panel-border-radius: 2rem\`
- \`panel-backdrop-filter: blur(24px) saturate(1.45) brightness(1.01)\`
- Gradient: \`from-[rgba(255,253,250,0.76)]\` through warm mids to \`[rgba(250,245,238,0.68)]\`

### Accessibility
- Pass \`role="region"\` + \`aria-label\` to expose the panel as a named landmark.
- Animation honours \`prefers-reduced-motion\`.
- Focus ring appears when \`tabIndex\` is provided.

### RTL
No directional CSS — RTL-safe out of the box.
        `,
            },
        },
    },
    argTypes: {
        elevation: {
            options: ['flat', 'soft', 'raised', 'floating'],
            control: { type: 'select' },
            description: 'Visual depth of the glass surface.',
        },
        padding: {
            options: ['none', 'sm', 'md', 'lg'],
            control: { type: 'select' },
        },
        animate: { control: 'boolean' },
        showDecorations: { control: 'boolean' },
        hoverScale: { control: { type: 'range', min: 1, max: 1.03, step: 0.001 } },
        hoverY: { control: { type: 'range', min: -20, max: 0 } },
    },
    decorators: [
        (Story) => (
            <div
                style={{
                    background: 'linear-gradient(135deg,#775262 0%,#5B3B4A 100%)',
                    padding: '3rem',
                    borderRadius: '1rem',
                    minWidth: '400px',
                }}
            >
                <Story />
            </div>
        ),
    ],
};

export default meta;
type Story = StoryObj<typeof GlassPanel>;

// ─── Stories ──────────────────────────────────────────────────────────────────

export const Default: Story = {
    args: {
        elevation: 'raised',
        padding: 'md',
        animate: false, // disable in Storybook for clean static view
        showDecorations: true,
    },
    render: (args) => (
        <GlassPanel {...args}>
            <p style={{ color: 'rgba(46,25,43,0.82)', margin: 0 }}>
                Default GlassPanel — elevation: raised
            </p>
        </GlassPanel>
    ),
};

export const Flat: Story = {
    args: { elevation: 'flat', animate: false },
    render: (args) => (
        <GlassPanel {...args}>
            <p style={{ color: 'rgba(46,25,43,0.82)', margin: 0 }}>Elevation: flat</p>
        </GlassPanel>
    ),
};

export const Soft: Story = {
    args: { elevation: 'soft', animate: false },
    render: (args) => (
        <GlassPanel {...args}>
            <p style={{ color: 'rgba(46,25,43,0.82)', margin: 0 }}>Elevation: soft</p>
        </GlassPanel>
    ),
};

export const Floating: Story = {
    args: { elevation: 'floating', animate: false },
    render: (args) => (
        <GlassPanel {...args}>
            <p style={{ color: 'rgba(46,25,43,0.82)', margin: 0 }}>Elevation: floating</p>
        </GlassPanel>
    ),
};

export const AsSemanticRegion: Story = {
    name: 'As semantic landmark (region)',
    args: {
        elevation: 'raised',
        animate: false,
        role: 'region',
        'aria-label': 'Consultation information',
    },
    render: (args) => (
        <GlassPanel {...args}>
            <h2 style={{ margin: '0 0 0.5rem', color: '#775262' }}>Consultation</h2>
            <p style={{ margin: 0, color: 'rgba(46,25,43,0.82)' }}>
                Book a private consultation with our specialist.
            </p>
        </GlassPanel>
    ),
};

export const NoDecorations: Story = {
    name: 'Decorations off (nested panel)',
    args: { elevation: 'soft', animate: false, showDecorations: false },
    render: (args) => (
        <GlassPanel elevation="raised" animate={false}>
            <GlassPanel {...args}>
                <p style={{ margin: 0, color: 'rgba(46,25,43,0.82)' }}>
                    Inner panel — decorations disabled to prevent stacking.
                </p>
            </GlassPanel>
        </GlassPanel>
    ),
};

export const WithAnimation: Story = {
    name: 'With entrance animation',
    args: { elevation: 'raised', animate: true, showDecorations: true },
    render: (args) => (
        <GlassPanel {...args}>
            <p style={{ color: 'rgba(46,25,43,0.82)', margin: 0 }}>
                Scroll-triggered entrance — refresh or scroll into view.
            </p>
        </GlassPanel>
    ),
};
