import { describe, expect, it } from 'vitest';
import {
    ADMIN_NAV_SECTION_IDS,
    canViewAdminNavItem,
    filterAdminNavItems,
    groupAdminNavItems,
    getAllowedRolesForNavItem,
} from '@/components/admin/adminNavigationAccess';

describe('adminNavigationAccess', () => {
    it('defaults regular admin tabs to admin and superadmin', () => {
        expect(
            getAllowedRolesForNavItem({
                id: 'dashboard',
                section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
            })
        ).toEqual(['admin', 'superadmin']);
    });

    it('treats restricted admin tabs as superadmin-only', () => {
        expect(
            getAllowedRolesForNavItem({
                id: 'admin-users',
                section: ADMIN_NAV_SECTION_IDS.USER_MANAGEMENT,
            })
        ).toEqual(['superadmin']);
        expect(
            getAllowedRolesForNavItem({
                id: 'chatbot',
                section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
            })
        ).toEqual(['superadmin']);
        expect(
            getAllowedRolesForNavItem({
                id: 'agent-platform',
                section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
            })
        ).toEqual(['superadmin']);
    });

    it('filters allItems into menuItems based on role', () => {
        const allItems = [
            {
                id: 'dashboard',
                label: 'Dashboard',
                section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
            },
            {
                id: 'admin-users',
                label: 'Users',
                section: ADMIN_NAV_SECTION_IDS.USER_MANAGEMENT,
            },
            {
                id: 'chatbot',
                label: 'Chatbot',
                section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
            },
            {
                id: 'settings',
                label: 'Settings',
                section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
            },
        ];

        expect(filterAdminNavItems('admin', allItems).map((item) => item.id)).toEqual([
            'dashboard',
            'settings',
        ]);

        expect(filterAdminNavItems('superadmin', allItems).map((item) => item.id)).toEqual([
            'dashboard',
            'admin-users',
            'chatbot',
            'settings',
        ]);
    });

    it('supports explicit role overrides for future extensions', () => {
        expect(
            canViewAdminNavItem('admin', {
                id: 'custom-tab',
                section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
                allowedRoles: ['superadmin'],
            })
        ).toBe(false);

        expect(
            canViewAdminNavItem('superadmin', {
                id: 'custom-tab',
                section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
                allowedRoles: ['superadmin'],
            })
        ).toBe(true);
    });

    it('groups visible menu items into ordered logical sections', () => {
        const allItems = [
            {
                id: 'dashboard',
                label: 'Dashboard',
                section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
            },
            {
                id: 'news',
                label: 'News',
                section: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
            },
            {
                id: 'procedures',
                label: 'Procedures',
                section: ADMIN_NAV_SECTION_IDS.BUSINESS_OPERATIONS,
            },
            {
                id: 'chatbot',
                label: 'Chatbot',
                section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
            },
        ];

        expect(groupAdminNavItems('admin', allItems)).toEqual([
            {
                id: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
                items: [allItems[0]],
            },
            {
                id: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
                items: [allItems[1]],
            },
            {
                id: ADMIN_NAV_SECTION_IDS.BUSINESS_OPERATIONS,
                items: [allItems[2]],
            },
        ]);

        expect(groupAdminNavItems('superadmin', allItems)).toEqual([
            {
                id: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
                items: [allItems[0]],
            },
            {
                id: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
                items: [allItems[1]],
            },
            {
                id: ADMIN_NAV_SECTION_IDS.BUSINESS_OPERATIONS,
                items: [allItems[2]],
            },
            {
                id: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
                items: [allItems[3]],
            },
        ]);
    });
});
