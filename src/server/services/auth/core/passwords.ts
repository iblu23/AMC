import {
    changePasswordInService as changePasswordInServiceLegacy,
    getAuditLogsInService as getAuditLogsInServiceLegacy,
    registerInService as registerInServiceLegacy,
    resetAdminUserPasswordInService as resetAdminUserPasswordInServiceLegacy,
    updateAdminUserEmailInService as updateAdminUserEmailInServiceLegacy,
    updateAdminUserRoleInService as updateAdminUserRoleInServiceLegacy,
    validatePasswordStrength as validatePasswordStrengthLegacy,
} from './legacy';

type PasswordCapabilityDeps = {
    validatePasswordStrength: typeof validatePasswordStrengthLegacy;
    registerInService: typeof registerInServiceLegacy;
    changePasswordInService: typeof changePasswordInServiceLegacy;
    updateAdminUserEmailInService: typeof updateAdminUserEmailInServiceLegacy;
    resetAdminUserPasswordInService: typeof resetAdminUserPasswordInServiceLegacy;
    updateAdminUserRoleInService: typeof updateAdminUserRoleInServiceLegacy;
    getAuditLogsInService: typeof getAuditLogsInServiceLegacy;
};

export function createPasswordCapability(deps: PasswordCapabilityDeps) {
    return {
        validatePasswordStrength: deps.validatePasswordStrength,
        registerInService: deps.registerInService,
        changePasswordInService: deps.changePasswordInService,
        updateAdminUserEmailInService: deps.updateAdminUserEmailInService,
        resetAdminUserPasswordInService: deps.resetAdminUserPasswordInService,
        updateAdminUserRoleInService: deps.updateAdminUserRoleInService,
        getAuditLogsInService: deps.getAuditLogsInService,
    };
}

const passwordCapability = createPasswordCapability({
    validatePasswordStrength: validatePasswordStrengthLegacy,
    registerInService: registerInServiceLegacy,
    changePasswordInService: changePasswordInServiceLegacy,
    updateAdminUserEmailInService: updateAdminUserEmailInServiceLegacy,
    resetAdminUserPasswordInService: resetAdminUserPasswordInServiceLegacy,
    updateAdminUserRoleInService: updateAdminUserRoleInServiceLegacy,
    getAuditLogsInService: getAuditLogsInServiceLegacy,
});

export const validatePasswordStrength = passwordCapability.validatePasswordStrength;
export const registerInService = passwordCapability.registerInService;
export const changePasswordInService = passwordCapability.changePasswordInService;
export const updateAdminUserEmailInService = passwordCapability.updateAdminUserEmailInService;
export const resetAdminUserPasswordInService = passwordCapability.resetAdminUserPasswordInService;
export const updateAdminUserRoleInService = passwordCapability.updateAdminUserRoleInService;
export const getAuditLogsInService = passwordCapability.getAuditLogsInService;
