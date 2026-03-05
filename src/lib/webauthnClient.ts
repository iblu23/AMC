import {
    startAuthentication,
    startRegistration,
    type AuthenticationResponseJSON,
    type PublicKeyCredentialCreationOptionsJSON,
    type PublicKeyCredentialRequestOptionsJSON,
    type RegistrationResponseJSON,
} from '@simplewebauthn/browser';

function ensureBrowserWebauthnAvailable(): void {
    if (typeof window === 'undefined') {
        throw new Error('WebAuthn is only available in browser context');
    }

    if (!window.PublicKeyCredential) {
        throw new Error('This browser does not support WebAuthn hardware keys');
    }

    if (!window.isSecureContext) {
        throw new Error('WebAuthn requires a secure context (HTTPS)');
    }
}

export async function runWebauthnRegistrationCeremony(
    options: PublicKeyCredentialCreationOptionsJSON
): Promise<RegistrationResponseJSON> {
    ensureBrowserWebauthnAvailable();

    return startRegistration({ optionsJSON: options });
}

export async function runWebauthnAuthenticationCeremony(
    options: PublicKeyCredentialRequestOptionsJSON
): Promise<AuthenticationResponseJSON> {
    ensureBrowserWebauthnAvailable();

    return startAuthentication({ optionsJSON: options });
}
