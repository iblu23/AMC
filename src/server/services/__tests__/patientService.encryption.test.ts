import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    countPatientsMock,
    findPatientByEmailMock,
    findPatientByIdMock,
    insertPatientMock,
    listPatientsMock,
    updatePatientMock,
    encryptSensitiveValueMock,
    decryptSensitiveValueMock,
} = vi.hoisted(() => ({
    countPatientsMock: vi.fn(),
    findPatientByEmailMock: vi.fn(),
    findPatientByIdMock: vi.fn(),
    insertPatientMock: vi.fn(),
    listPatientsMock: vi.fn(),
    updatePatientMock: vi.fn(),
    encryptSensitiveValueMock: vi.fn((value: string) => `enc:${value}`),
    decryptSensitiveValueMock: vi.fn((value: string) =>
        value.startsWith('enc:')
            ? value.slice(4)
            : (() => {
                  throw new Error('not encrypted');
              })()
    ),
}));

vi.mock('@/server/repositories/patient.repository', async () => {
    const actual = await vi.importActual<typeof import('@/server/repositories/patient.repository')>(
        '@/server/repositories/patient.repository'
    );

    return {
        ...actual,
        countPatients: countPatientsMock,
        findPatientByEmail: findPatientByEmailMock,
        findPatientById: findPatientByIdMock,
        insertPatient: insertPatientMock,
        listPatients: listPatientsMock,
        updatePatient: updatePatientMock,
    };
});

vi.mock('@/server/security/encryption', () => ({
    encryptSensitiveValue: encryptSensitiveValueMock,
    decryptSensitiveValue: decryptSensitiveValueMock,
}));

import {
    createPatientInService,
    getPatientInService,
    listPatientsInService,
    updatePatientInService,
} from '@/server/services/patientService';

describe('patientService encryption', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('encrypts sensitive fields when creating a patient', async () => {
        findPatientByEmailMock.mockResolvedValue(null);
        insertPatientMock.mockResolvedValue({ id: 1 });

        await createPatientInService({
            first_name: 'Anna',
            last_name: 'Nowak',
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            medical_history: { allergies: ['latex'] },
        });

        expect(insertPatientMock).toHaveBeenCalledWith(
            expect.objectContaining({
                pesel: 'enc:90010112345',
                date_of_birth: 'enc:1990-01-01',
                medical_history: 'enc:{"allergies":["latex"]}',
            })
        );
    });

    it('decrypts sensitive fields when fetching a patient', async () => {
        findPatientByIdMock.mockResolvedValue({
            id: 1,
            first_name: 'Anna',
            last_name: 'Nowak',
            pesel: 'enc:90010112345',
            date_of_birth: 'enc:1990-01-01',
            medical_history: 'enc:{"allergies":["latex"]}',
            is_active: 1,
        });

        const patient = await getPatientInService('1');

        expect(patient).toMatchObject({
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            medical_history: { allergies: ['latex'] },
        });
    });

    it('keeps legacy plaintext values readable while encrypting on update', async () => {
        findPatientByIdMock.mockResolvedValue({
            id: 1,
            first_name: 'Anna',
            last_name: 'Nowak',
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            medical_history: '{"allergies":["latex"]}',
            email: null,
            phone: null,
            address: null,
            notes: null,
            is_active: 1,
        });

        await updatePatientInService('1', { notes: 'updated' });

        expect(updatePatientMock).toHaveBeenCalledWith(
            expect.objectContaining({
                pesel: 'enc:90010112345',
                date_of_birth: 'enc:1990-01-01',
                medical_history: 'enc:{"allergies":["latex"]}',
            })
        );
    });

    it('decrypts sensitive fields in patient list results', async () => {
        listPatientsMock.mockResolvedValue([
            {
                id: 1,
                first_name: 'Anna',
                last_name: 'Nowak',
                pesel: 'enc:90010112345',
                date_of_birth: 'enc:1990-01-01',
                medical_history: 'enc:{"allergies":["latex"]}',
                is_active: 1,
            },
        ]);
        countPatientsMock.mockResolvedValue(1);

        const result = await listPatientsInService({
            activeOnly: false,
            page: 1,
            limit: 10,
        });

        expect(result.patients[0]).toMatchObject({
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            medical_history: { allergies: ['latex'] },
        });
    });
});
