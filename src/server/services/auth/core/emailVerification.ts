import {
    resendAdminEmailVerificationInService as resendAdminEmailVerificationInServiceLegacy,
    verifyAdminEmailInService as verifyAdminEmailInServiceLegacy,
} from './legacy';

type EmailVerificationCapabilityDeps = {
    resendAdminEmailVerificationInService: typeof resendAdminEmailVerificationInServiceLegacy;
    verifyAdminEmailInService: typeof verifyAdminEmailInServiceLegacy;
};

export function createEmailVerificationCapability(deps: EmailVerificationCapabilityDeps) {
    return {
        resendAdminEmailVerificationInService: deps.resendAdminEmailVerificationInService,
        verifyAdminEmailInService: deps.verifyAdminEmailInService,
    };
}

const emailVerificationCapability = createEmailVerificationCapability({
    resendAdminEmailVerificationInService: resendAdminEmailVerificationInServiceLegacy,
    verifyAdminEmailInService: verifyAdminEmailInServiceLegacy,
});

export const resendAdminEmailVerificationInService =
    emailVerificationCapability.resendAdminEmailVerificationInService;
export const verifyAdminEmailInService = emailVerificationCapability.verifyAdminEmailInService;
