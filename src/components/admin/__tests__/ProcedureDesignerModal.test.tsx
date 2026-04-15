import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ProcedureDesignerModal from '@/components/admin/ProcedureDesignerModal';

const { getProcedureMock, createProcedureMock, updateProcedureMock } = vi.hoisted(() => ({
    getProcedureMock: vi.fn(),
    createProcedureMock: vi.fn(),
    updateProcedureMock: vi.fn(),
}));

vi.mock('@/services/adminApi', () => ({
    adminApi: {
        getProcedure: getProcedureMock,
        createProcedure: createProcedureMock,
        updateProcedure: updateProcedureMock,
    },
}));

describe('ProcedureDesignerModal', () => {
    it('loads procedure and persists update flow', async () => {
        const user = userEvent.setup();
        getProcedureMock.mockResolvedValue({
            success: true,
            data: {
                id: 14,
                name: 'Existing Procedure',
                slug: 'existing-procedure',
                description: '',
                duration_minutes: 60,
                price: 0,
                is_active: true,
                created_at: '2026-01-01T00:00:00Z',
                updated_at: '2026-01-01T00:00:00Z',
                treatment: {
                    locale: 'pl',
                    objective: 'Existing objective',
                    workflow_steps: [{ id: 'step-1', order: 0, title: 'Prepare' }],
                },
            },
        });
        updateProcedureMock.mockResolvedValue({
            success: true,
            data: {
                id: 14,
                name: 'Updated Procedure',
                slug: 'updated-procedure',
                description: '',
                duration_minutes: 60,
                price: 0,
                is_active: true,
                created_at: '2026-01-01T00:00:00Z',
                updated_at: '2026-01-01T00:00:00Z',
            },
        });

        const onClose = vi.fn();
        const onPersisted = vi.fn();

        render(
            <ProcedureDesignerModal
                isOpen
                procedureId={14}
                onClose={onClose}
                onPersisted={onPersisted}
            />
        );

        await waitFor(() =>
            expect(
                screen.getByRole('heading', { name: /update procedure blueprint/i })
            ).toBeInTheDocument()
        );

        const titleInput = screen.getByLabelText('Title *');
        await user.clear(titleInput);
        await user.type(titleInput, 'Updated Procedure');
        await user.click(screen.getByRole('button', { name: /save changes/i }));

        await waitFor(() => expect(updateProcedureMock).toHaveBeenCalledTimes(1));
        expect(onPersisted).toHaveBeenCalledTimes(1);
    });

    it('supports escape to close', async () => {
        const user = userEvent.setup();
        getProcedureMock.mockResolvedValue({ success: true, data: null });

        const onClose = vi.fn();

        render(<ProcedureDesignerModal isOpen onClose={onClose} />);

        await user.keyboard('{Escape}');

        expect(onClose).toHaveBeenCalled();
    });
});
