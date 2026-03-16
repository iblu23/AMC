import LocalSeoManagerContainer from './local-seo/LocalSeoManagerContainer';

interface LocalSeoManagerProps {
    userRole?: string | null;
}

export default function LocalSeoManager({ userRole = null }: LocalSeoManagerProps) {
    return <LocalSeoManagerContainer userRole={userRole} />;
}
