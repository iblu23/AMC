import UnifiedPriceListClientIsland, {
    type UnifiedPriceListProps,
} from './UnifiedPriceListClientIsland';

export type { UnifiedPriceListProps };

export default function UnifiedPriceListServerWrapper(props: UnifiedPriceListProps) {
    return <UnifiedPriceListClientIsland {...props} />;
}
