import type { Meta, StoryObj } from '@storybook/react';
import { MagneticButton } from './MagneticButton';

const meta: Meta<typeof MagneticButton> = {
    title: 'Components/MagneticButton',
    component: MagneticButton,
    parameters: {
        layout: 'centered',
    },
    tags: ['autodocs'],
    argTypes: {
        children: {
            control: 'text',
            description: 'Button content',
        },
        className: {
            control: 'text',
            description: 'Additional CSS classes',
        },
    },
};

export default meta;
type Story = StoryObj<typeof MagneticButton>;

export const Primary: Story = {
    args: {
        children: 'Magnetic Button',
        className: 'bg-primary text-white px-8 py-4 rounded-full',
    },
};

export const Secondary: Story = {
    args: {
        children: 'Secondary Style',
        className: 'bg-secondary text-white px-6 py-3 rounded-lg',
    },
};

export const Large: Story = {
    args: {
        children: 'Large Button',
        className: 'bg-primary text-white px-12 py-6 rounded-full text-xl',
    },
};

export const WithIcon: Story = {
    args: {
        children: (
            <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M14 5l7 7m0 0l-7 7m7-7H3"
                    />
                </svg>
                Click Me
            </span>
        ),
        className: 'bg-gradient-purple text-white px-8 py-4 rounded-full',
    },
};
