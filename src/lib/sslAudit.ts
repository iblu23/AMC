/**
 * SSL/TLS certificate and HSTS header audit utilities.
 * Checks certificate expiry, HSTS presence and configuration.
 */

import * as https from 'https';
import { log } from '@/lib/logger';

export interface SslCertInfo {
    subject: string;
    issuer: string;
    validFrom: string;
    validTo: string;
    daysUntilExpiry: number;
    serialNumber: string;
    fingerprint: string;
    protocol: string;
    isExpired: boolean;
    isExpiringSoon: boolean; // <30 days
}

export interface HstsInfo {
    present: boolean;
    maxAge: number | null;
    includeSubDomains: boolean;
    preload: boolean;
    rawHeader: string | null;
    recommendations: string[];
}

export interface SslAuditResult {
    domain: string;
    certificate: SslCertInfo | null;
    hsts: HstsInfo;
    httpsEnforced: boolean;
    securityHeaders: Record<string, string | null>;
    overallStatus: 'healthy' | 'warning' | 'critical';
    issues: Array<{
        severity: 'critical' | 'warning' | 'info';
        message: string;
    }>;
    auditedAt: string;
}

const EXPIRY_WARNING_DAYS = 30;

/**
 * Performs a live SSL/HSTS audit for the given domain.
 */
export async function buildSslAuditReport(
    domain: string = 'advanced.com.pl'
): Promise<SslAuditResult> {
    const now = new Date().toISOString();
    const issues: SslAuditResult['issues'] = [];

    let certificate: SslCertInfo | null = null;
    const hsts: HstsInfo = {
        present: false,
        maxAge: null,
        includeSubDomains: false,
        preload: false,
        rawHeader: null,
        recommendations: [],
    };
    let httpsEnforced = false;
    const securityHeaders: Record<string, string | null> = {
        'strict-transport-security': null,
        'x-content-type-options': null,
        'x-frame-options': null,
        'x-xss-protection': null,
        'content-security-policy': null,
        'referrer-policy': null,
        'permissions-policy': null,
    };

    try {
        const { cert, headers, protocol } = await fetchCertificateAndHeaders(domain);

        if (cert) {
            const validFrom = new Date(cert.valid_from);
            const validTo = new Date(cert.valid_to);
            const daysUntilExpiry = Math.floor(
                (validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
            );
            const isExpired = daysUntilExpiry < 0;
            const isExpiringSoon = !isExpired && daysUntilExpiry < EXPIRY_WARNING_DAYS;

            certificate = {
                subject: cert.subject?.CN ?? cert.subject?.O ?? domain,
                issuer: cert.issuer?.O ?? cert.issuer?.CN ?? 'Unknown',
                validFrom: validFrom.toISOString(),
                validTo: validTo.toISOString(),
                daysUntilExpiry: Math.max(0, daysUntilExpiry),
                serialNumber: cert.serialNumber ?? '',
                fingerprint: cert.fingerprint ?? '',
                protocol: protocol ?? 'TLS',
                isExpired,
                isExpiringSoon,
            };

            if (isExpired) {
                issues.push({
                    severity: 'critical',
                    message: `SSL certificate expired ${Math.abs(daysUntilExpiry)} days ago.`,
                });
            } else if (isExpiringSoon) {
                issues.push({
                    severity: 'warning',
                    message: `SSL certificate expires in ${daysUntilExpiry} days. Renew soon.`,
                });
            }
        }

        // Parse security headers
        for (const key of Object.keys(securityHeaders)) {
            const value = headers[key];
            securityHeaders[key] = typeof value === 'string' ? value : null;
        }

        // Parse HSTS
        const hstsHeader = securityHeaders['strict-transport-security'];
        if (hstsHeader) {
            hsts.present = true;
            hsts.rawHeader = hstsHeader;

            const maxAgeMatch = hstsHeader.match(/max-age=(\d+)/i);
            if (maxAgeMatch) {
                hsts.maxAge = parseInt(maxAgeMatch[1], 10);
            }
            hsts.includeSubDomains = /includesubdomains/i.test(hstsHeader);
            hsts.preload = /preload/i.test(hstsHeader);

            // Recommendations
            if (hsts.maxAge !== null && hsts.maxAge < 31536000) {
                hsts.recommendations.push(
                    `max-age is ${hsts.maxAge}s (${Math.floor(hsts.maxAge / 86400)} days). Recommend at least 31536000 (1 year).`
                );
                issues.push({
                    severity: 'warning',
                    message: `HSTS max-age is only ${Math.floor((hsts.maxAge ?? 0) / 86400)} days. Recommend 1 year minimum.`,
                });
            }
            if (!hsts.includeSubDomains) {
                hsts.recommendations.push('Add includeSubDomains for broader protection.');
            }
            if (!hsts.preload) {
                hsts.recommendations.push(
                    'Add preload directive and submit to hstspreload.org for browser-level enforcement.'
                );
            }
        } else {
            issues.push({
                severity: 'warning',
                message: 'HSTS header is not present. Add Strict-Transport-Security for HTTPS enforcement.',
            });
            hsts.recommendations.push('Add Strict-Transport-Security header.');
        }

        // Check X-Content-Type-Options
        if (!securityHeaders['x-content-type-options']) {
            issues.push({
                severity: 'info',
                message: 'X-Content-Type-Options header is missing. Add "nosniff" to prevent MIME sniffing.',
            });
        }

        httpsEnforced = true; // If we got a cert, HTTPS is working

    } catch (err) {
        log.warn('SSL audit failed to connect', { domain, error: err });
        issues.push({
            severity: 'critical',
            message: `Could not establish HTTPS connection to ${domain}. Verify SSL configuration.`,
        });
    }

    // Determine overall status
    let overallStatus: SslAuditResult['overallStatus'] = 'healthy';
    if (issues.some((i) => i.severity === 'critical')) {
        overallStatus = 'critical';
    } else if (issues.some((i) => i.severity === 'warning')) {
        overallStatus = 'warning';
    }

    return {
        domain,
        certificate,
        hsts,
        httpsEnforced,
        securityHeaders,
        overallStatus,
        issues,
        auditedAt: now,
    };
}

interface CertInfo {
    valid_from: string;
    valid_to: string;
    subject?: { CN?: string; O?: string };
    issuer?: { CN?: string; O?: string };
    serialNumber?: string;
    fingerprint?: string;
}

async function fetchCertificateAndHeaders(
    domain: string
): Promise<{ cert: CertInfo | null; headers: Record<string, string>; protocol: string }> {
    return new Promise((resolve, reject) => {
        const req = https.request(
            {
                hostname: domain,
                port: 443,
                method: 'HEAD',
                path: '/',
                timeout: 10_000,
                rejectUnauthorized: false, // We want to inspect even invalid certs
            },
            (res) => {
                const socket = res.socket as import('tls').TLSSocket;
                let cert: CertInfo | null = null;
                let protocol = 'TLS';

                try {
                    const peerCert = socket.getPeerCertificate();
                    if (peerCert && peerCert.valid_from) {
                        cert = {
                            valid_from: peerCert.valid_from,
                            valid_to: peerCert.valid_to,
                            subject: peerCert.subject as CertInfo['subject'],
                            issuer: peerCert.issuer as CertInfo['issuer'],
                            serialNumber: peerCert.serialNumber,
                            fingerprint: peerCert.fingerprint,
                        };
                    }
                    protocol = socket.getProtocol?.() ?? 'TLS';
                } catch {
                    // Certificate not available
                }

                const headers: Record<string, string> = {};
                for (const [key, value] of Object.entries(res.headers)) {
                    if (typeof value === 'string') {
                        headers[key.toLowerCase()] = value;
                    } else if (Array.isArray(value)) {
                        headers[key.toLowerCase()] = value.join(', ');
                    }
                }

                res.resume();
                resolve({ cert, headers, protocol });
            }
        );

        req.on('error', reject);
        req.on('timeout', () => {
            req.destroy(new Error('SSL audit connection timed out'));
        });
        req.end();
    });
}
