import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    countPatientsMock,
    findPatientByIdMock,
    insertPatientMock,
    listPatientEmailRecordsMock,
    listPatientsForFilteringMock,
    listPatientsMock,
    updatePatientMock,
    encryptSensitiveValueMock,
    decryptSensitiveValueMock,
} = vi.hoisted(() => ({
    countPatientsMock: vi.fn(),
    findPatientByIdMock: vi.fn(),
    insertPatientMock: vi.fn(),
    listPatientEmailRecordsMock: vi.fn(),
    listPatientsForFilteringMock: vi.fn(),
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
        findPatientById: findPatientByIdMock,
        insertPatient: insertPatientMock,
        listPatientEmailRecords: listPatientEmailRecordsMock,
        listPatientsForFiltering: listPatientsForFilteringMock,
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
        listPatientEmailRecordsMock.mockResolvedValue([]);
        insertPatientMock.mockResolvedValue({ id: 1 });

        await createPatientInService({
            first_name: 'Anna',
            last_name: 'Nowak',
            email: 'anna@example.com',
            phone: '+48123123123',
            address: 'Szczecin, Polska',
            notes: 'VIP patient',
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            medical_history: { allergies: ['latex'] },
        });

        expect(insertPatientMock).toHaveBeenCalledWith(
            expect.objectContaining({
                email: 'enc:anna@example.com',
                phone: 'enc:+48123123123',
                pesel: 'enc:90010112345',
                date_of_birth: 'enc:1990-01-01',
                address: 'enc:Szczecin, Polska',
                medical_history: 'enc:{"allergies":["latex"]}',
                notes: 'enc:VIP patient',
            })
        );
    });

    it('decrypts sensitive fields when fetching a patient', async () => {
        findPatientByIdMock.mockResolvedValue({
            id: 1,
            first_name: 'Anna',
            last_name: 'Nowak',
            email: 'enc:anna@example.com',
            phone: 'enc:+48123123123',
            pesel: 'enc:90010112345',
            date_of_birth: 'enc:1990-01-01',
            address: 'enc:Szczecin, Polska',
            medical_history: 'enc:{"allergies":["latex"]}',
            notes: 'enc:VIP patient',
            is_active: 1,
        });

        const patient = await getPatientInService('1');

        expect(patient).toMatchObject({
            email: 'anna@example.com',
            phone: '+48123123123',
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            address: 'Szczecin, Polska',
            medical_history: { allergies: ['latex'] },
            notes: 'VIP patient',
        });
    });

    it('keeps legacy plaintext values readable while encrypting on update', async () => {
        listPatientEmailRecordsMock.mockResolvedValue([]);
        findPatientByIdMock.mockResolvedValue({
            id: 1,
            first_name: 'Anna',
            last_name: 'Nowak',
            email: 'anna@example.com',
            phone: '+48123123123',
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            address: 'Szczecin, Polska',
            medical_history: '{"allergies":["latex"]}',
            notes: 'VIP patient',
            is_active: 1,
        });

        await updatePatientInService('1', { notes: 'updated' });

        expect(updatePatientMock).toHaveBeenCalledWith(
            expect.objectContaining({
                email: 'enc:anna@example.com',
                phone: 'enc:+48123123123',
                pesel: 'enc:90010112345',
                date_of_birth: 'enc:1990-01-01',
                address: 'enc:Szczecin, Polska',
                medical_history: 'enc:{"allergies":["latex"]}',
                notes: 'enc:updated',
            })
        );
    });

    it('decrypts sensitive fields in patient list results', async () => {
        listPatientsMock.mockResolvedValue([
            {
                id: 1,
                first_name: 'Anna',
                last_name: 'Nowak',
                email: 'enc:anna@example.com',
                phone: 'enc:+48123123123',
                pesel: 'enc:90010112345',
                date_of_birth: 'enc:1990-01-01',
                address: 'enc:Szczecin, Polska',
                medical_history: 'enc:{"allergies":["latex"]}',
                notes: 'enc:VIP patient',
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
            email: 'anna@example.com',
            phone: '+48123123123',
            pesel: '90010112345',
            date_of_birth: '1990-01-01',
            address: 'Szczecin, Polska',
            medical_history: { allergies: ['latex'] },
            notes: 'VIP patient',
        });
    });

    it('prevents duplicate emails when existing values are encrypted', async () => {
        listPatientEmailRecordsMock.mockResolvedValue([{ id: 1, email: 'enc:anna@example.com' }]);

        await expect(
            createPatientInService({
                first_name: 'Anna',
                last_name: 'Nowak',
                email: 'anna@example.com',
            })
        ).rejects.toThrow('A patient with this email already exists');
    });

    it('supports search across decrypted encrypted email and phone', async () => {
        listPatientsForFilteringMock.mockResolvedValue([
            {
                id: 1,
                first_name: 'Anna',
                last_name: 'Nowak',
                email: 'enc:anna@example.com',
                phone: 'enc:+48123123123',
                pesel: 'enc:90010112345',
                date_of_birth: 'enc:1990-01-01',
                address: 'enc:Szczecin, Polska',
                medical_history: 'enc:{"allergies":["latex"]}',
                notes: 'enc:VIP patient',
                is_active: 1,
            },
        ]);

        const result = await listPatientsInService({
            activeOnly: false,
            page: 1,
            limit: 10,
            search: 'anna@example.com',
        });

        expect(result.pagination.total).toBe(1);
        expect(result.patients[0]).toMatchObject({
            email: 'anna@example.com',
            phone: '+48123123123',
        });
    });
});
