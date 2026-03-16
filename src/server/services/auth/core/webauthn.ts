import {
    beginWebauthnAuthenticationInService as beginWebauthnAuthenticationInServiceLegacy,
    beginWebauthnRegistrationInService as beginWebauthnRegistrationInServiceLegacy,
    disableTwoFactorInService as disableTwoFactorInServiceLegacy,
    finishWebauthnAuthenticationInService as finishWebauthnAuthenticationInServiceLegacy,
    finishWebauthnRegistrationInService as finishWebauthnRegistrationInServiceLegacy,
    getTwoFactorStatusInService as getTwoFactorStatusInServiceLegacy,
    initializeTwoFactorSetupInService as initializeTwoFactorSetupInServiceLegacy,
    listWebauthnCredentialsInService as listWebauthnCredentialsInServiceLegacy,
    regenerateTwoFactorRecoveryCodesInService as regenerateTwoFactorRecoveryCodesInServiceLegacy,
    revokeWebauthnCredentialInService as revokeWebauthnCredentialInServiceLegacy,
    verifyTwoFactorSetupInService as verifyTwoFactorSetupInServiceLegacy,
} from './legacy';

type WebauthnCapabilityDeps = {
    initializeTwoFactorSetupInService: typeof initializeTwoFactorSetupInServiceLegacy;
    verifyTwoFactorSetupInService: typeof verifyTwoFactorSetupInServiceLegacy;
    regenerateTwoFactorRecoveryCodesInService: typeof regenerateTwoFactorRecoveryCodesInServiceLegacy;
    disableTwoFactorInService: typeof disableTwoFactorInServiceLegacy;
    beginWebauthnRegistrationInService: typeof beginWebauthnRegistrationInServiceLegacy;
    finishWebauthnRegistrationInService: typeof finishWebauthnRegistrationInServiceLegacy;
    beginWebauthnAuthenticationInService: typeof beginWebauthnAuthenticationInServiceLegacy;
    finishWebauthnAuthenticationInService: typeof finishWebauthnAuthenticationInServiceLegacy;
    listWebauthnCredentialsInService: typeof listWebauthnCredentialsInServiceLegacy;
    revokeWebauthnCredentialInService: typeof revokeWebauthnCredentialInServiceLegacy;
    getTwoFactorStatusInService: typeof getTwoFactorStatusInServiceLegacy;
};

export function createWebauthnCapability(deps: WebauthnCapabilityDeps) {
    return {
        initializeTwoFactorSetupInService: deps.initializeTwoFactorSetupInService,
        verifyTwoFactorSetupInService: deps.verifyTwoFactorSetupInService,
        regenerateTwoFactorRecoveryCodesInService: deps.regenerateTwoFactorRecoveryCodesInService,
        disableTwoFactorInService: deps.disableTwoFactorInService,
        beginWebauthnRegistrationInService: deps.beginWebauthnRegistrationInService,
        finishWebauthnRegistrationInService: deps.finishWebauthnRegistrationInService,
        beginWebauthnAuthenticationInService: deps.beginWebauthnAuthenticationInService,
        finishWebauthnAuthenticationInService: deps.finishWebauthnAuthenticationInService,
        listWebauthnCredentialsInService: deps.listWebauthnCredentialsInService,
        revokeWebauthnCredentialInService: deps.revokeWebauthnCredentialInService,
        getTwoFactorStatusInService: deps.getTwoFactorStatusInService,
    };
}

const webauthnCapability = createWebauthnCapability({
    initializeTwoFactorSetupInService: initializeTwoFactorSetupInServiceLegacy,
    verifyTwoFactorSetupInService: verifyTwoFactorSetupInServiceLegacy,
    regenerateTwoFactorRecoveryCodesInService: regenerateTwoFactorRecoveryCodesInServiceLegacy,
    disableTwoFactorInService: disableTwoFactorInServiceLegacy,
    beginWebauthnRegistrationInService: beginWebauthnRegistrationInServiceLegacy,
    finishWebauthnRegistrationInService: finishWebauthnRegistrationInServiceLegacy,
    beginWebauthnAuthenticationInService: beginWebauthnAuthenticationInServiceLegacy,
    finishWebauthnAuthenticationInService: finishWebauthnAuthenticationInServiceLegacy,
    listWebauthnCredentialsInService: listWebauthnCredentialsInServiceLegacy,
    revokeWebauthnCredentialInService: revokeWebauthnCredentialInServiceLegacy,
    getTwoFactorStatusInService: getTwoFactorStatusInServiceLegacy,
});

export const initializeTwoFactorSetupInService =
    webauthnCapability.initializeTwoFactorSetupInService;
export const verifyTwoFactorSetupInService = webauthnCapability.verifyTwoFactorSetupInService;
export const regenerateTwoFactorRecoveryCodesInService =
    webauthnCapability.regenerateTwoFactorRecoveryCodesInService;
export const disableTwoFactorInService = webauthnCapability.disableTwoFactorInService;
export const beginWebauthnRegistrationInService =
    webauthnCapability.beginWebauthnRegistrationInService;
export const finishWebauthnRegistrationInService =
    webauthnCapability.finishWebauthnRegistrationInService;
export const beginWebauthnAuthenticationInService =
    webauthnCapability.beginWebauthnAuthenticationInService;
export const finishWebauthnAuthenticationInService =
    webauthnCapability.finishWebauthnAuthenticationInService;
export const listWebauthnCredentialsInService = webauthnCapability.listWebauthnCredentialsInService;
export const revokeWebauthnCredentialInService =
    webauthnCapability.revokeWebauthnCredentialInService;
export const getTwoFactorStatusInService = webauthnCapability.getTwoFactorStatusInService;
