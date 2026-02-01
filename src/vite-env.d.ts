/// <reference types="vite/client" />

declare module '*.svg' {
    import * as React from 'react';
    export const ReactComponent: React.FunctionComponent<
        React.SVGProps<SVGSVGElement> & { title?: string }
    >;
    const src: string;
    export default src;
}

declare module '*.jpg' {
    const src: string;
    export default src;
}

declare module '*.jpeg' {
    const src: string;
    export default src;
}

declare module '*.png' {
    const src: string;
    export default src;
}

declare module '*.webp' {
    const src: string;
    export default src;
}

declare module '*.gif' {
    const src: string;
    export default src;
}

declare module '*.mp4' {
    const src: string;
    export default src;
}

declare module '*.webm' {
    const src: string;
    export default src;
}

declare module 'coolshapes-react' {
    import * as React from 'react';

    interface CoolshapeProps {
        type?: string;
        index?: number;
        size?: number;
        noise?: boolean;
        random?: boolean;
    }

    export const Coolshape: React.FC<CoolshapeProps>;
    export const Star: React.FC<CoolshapeProps>;
    export const Flower: React.FC<CoolshapeProps>;
    export const Moon: React.FC<CoolshapeProps>;
    export const Triangle: React.FC<CoolshapeProps>;
    export const Misc: React.FC<CoolshapeProps>;
    export const Wheel: React.FC<CoolshapeProps>;
    export const Ellipse: React.FC<CoolshapeProps>;
    export const Rectangle: React.FC<CoolshapeProps>;
    export const Polygon: React.FC<CoolshapeProps>;
    export default Coolshape;
}
