import {
    deleteAdminUserInService as deleteAdminUserInServiceLegacy,
    getAdminUserSessionOverviewInService as getAdminUserSessionOverviewInServiceLegacy,
    getCurrentUserInService as getCurrentUserInServiceLegacy,
    listAdminUsersInService as listAdminUsersInServiceLegacy,
    loginInService as loginInServiceLegacy,
    logoutSessionInService as logoutSessionInServiceLegacy,
    refreshSessionInService as refreshSessionInServiceLegacy,
    terminateAdminUserSessionsInService as terminateAdminUserSessionsInServiceLegacy,
} from './legacy';

export type { LoginContext } from './legacy';

type SessionCapabilityDeps = {
    loginInService: typeof loginInServiceLegacy;
    getCurrentUserInService: typeof getCurrentUserInServiceLegacy;
    listAdminUsersInService: typeof listAdminUsersInServiceLegacy;
    deleteAdminUserInService: typeof deleteAdminUserInServiceLegacy;
    getAdminUserSessionOverviewInService: typeof getAdminUserSessionOverviewInServiceLegacy;
    terminateAdminUserSessionsInService: typeof terminateAdminUserSessionsInServiceLegacy;
    refreshSessionInService: typeof refreshSessionInServiceLegacy;
    logoutSessionInService: typeof logoutSessionInServiceLegacy;
};

export function createSessionCapability(deps: SessionCapabilityDeps) {
    return {
        loginInService: deps.loginInService,
        getCurrentUserInService: deps.getCurrentUserInService,
        listAdminUsersInService: deps.listAdminUsersInService,
        deleteAdminUserInService: deps.deleteAdminUserInService,
        getAdminUserSessionOverviewInService: deps.getAdminUserSessionOverviewInService,
        terminateAdminUserSessionsInService: deps.terminateAdminUserSessionsInService,
        refreshSessionInService: deps.refreshSessionInService,
        logoutSessionInService: deps.logoutSessionInService,
    };
}

const sessionCapability = createSessionCapability({
    loginInService: loginInServiceLegacy,
    getCurrentUserInService: getCurrentUserInServiceLegacy,
    listAdminUsersInService: listAdminUsersInServiceLegacy,
    deleteAdminUserInService: deleteAdminUserInServiceLegacy,
    getAdminUserSessionOverviewInService: getAdminUserSessionOverviewInServiceLegacy,
    terminateAdminUserSessionsInService: terminateAdminUserSessionsInServiceLegacy,
    refreshSessionInService: refreshSessionInServiceLegacy,
    logoutSessionInService: logoutSessionInServiceLegacy,
});

export const loginInService = sessionCapability.loginInService;
export const getCurrentUserInService = sessionCapability.getCurrentUserInService;
export const listAdminUsersInService = sessionCapability.listAdminUsersInService;
export const deleteAdminUserInService = sessionCapability.deleteAdminUserInService;
export const getAdminUserSessionOverviewInService =
    sessionCapability.getAdminUserSessionOverviewInService;
export const terminateAdminUserSessionsInService =
    sessionCapability.terminateAdminUserSessionsInService;
export const refreshSessionInService = sessionCapability.refreshSessionInService;
export const logoutSessionInService = sessionCapability.logoutSessionInService;
