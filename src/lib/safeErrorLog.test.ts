import { describe, expect, it } from 'vitest';
import { getSafeErrorLogDetails } from './safeErrorLog';

describe('getSafeErrorLogDetails', () => {
    it('extracts allowlisted fields from Error with metadata', () => {
        const error = Object.assign(new Error('smtp auth failed for user=mailer@example.com'), {
            code: 'EAUTH',
            statusCode: 503,
            smtpUser: 'mailer@example.com',
        });

        const result = getSafeErrorLogDetails(error);

        expect(result).toEqual({
            errorName: 'Error',
            errorMessage: 'smtp auth failed for user=mailer@example.com',
            errorCode: 'EAUTH',
            statusCode: 503,
        });
        expect(result).not.toHaveProperty('smtpUser');
    });

    it('handles non-error values safely', () => {
        expect(getSafeErrorLogDetails('failure')).toEqual({
            errorName: 'Error',
            errorMessage: 'failure',
        });

        expect(getSafeErrorLogDetails({ foo: 'bar' })).toEqual({
            errorName: 'UnknownError',
            errorMessage: 'Unknown error',
        });
    });
});
