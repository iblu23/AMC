import PageSeoEditor from '../editors/PageSeoEditor';
import type { PanelProps } from './types';

export default function BasicOnPagePanel({
    locale,
    canManage,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    return (
        <div className="space-y-4">
            <p className="text-sm text-[#5A6A7E]">
                Title tag (50–60 chars), meta description (120–160 chars), H1 override and
                canonical URL per page. Leave fields blank to fall back to each page&apos;s
                hardcoded defaults.
            </p>
            <PageSeoEditor
                locale={locale}
                canManage={canManage}
                sections={['basic']}
                onStatus={setStatusMessage}
                onError={setErrorMessage}
            />
        </div>
    );
}
