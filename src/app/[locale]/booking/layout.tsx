import { RouteAnalyticsBootstrap } from '@/app/components/RouteAnalyticsBootstrap';

export default function BookingLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
            <RouteAnalyticsBootstrap routeGroup="booking" />
        </>
    );
}
