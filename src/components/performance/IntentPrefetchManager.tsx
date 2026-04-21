import Script from 'next/script';

export function IntentPrefetchManager() {
    const prefetchScript = '(function(){var TARGET_PATHS=[\'/konsultacja\',\'/services\',\'/contact\'];var normalize=function(path){var clean=path.split(\'?\')[0].split(\'#\')[0];return clean.endsWith(\'/\')&&clean.length>1?clean.slice(0,-1):clean;};var locale=(function(path){var part=path.split(\'/\').filter(Boolean)[0]||\'pl\';return [\'pl\',\'en\',\'de\'].indexOf(part)>=0?part:\'pl\';})(window.location.pathname);var targets=TARGET_PATHS.map(function(p){return \'/\'+locale+p;});var connection=navigator.connection||{};var constrained=Boolean(connection.saveData)||connection.effectiveType===\'2g\'||connection.effectiveType===\'slow-2g\';var addPrefetch=function(path){var normalized=normalize(path);var match=targets.some(function(t){return normalize(t)===normalized;});if(!match)return;if(document.querySelector("link[rel=\'prefetch\'][href=\'"+normalized+"\']"))return;var l=document.createElement(\'link\');l.rel=\'prefetch\';l.as=\'document\';l.href=normalized;document.head.appendChild(l);};var idleKickoff=function(){if(constrained)return;for(var i=0;i<targets.length;i++){addPrefetch(targets[i]);}};if(\'requestIdleCallback\'in window){window.requestIdleCallback(idleKickoff,{timeout:2500});}else{setTimeout(idleKickoff,1200);}var onIntent=function(event){var target=event.target;if(!(target instanceof Element))return;var link=target.closest(\'a[href]\');if(!link)return;try{var url=new URL(link.href,window.location.origin);if(url.origin!==window.location.origin)return;addPrefetch(url.pathname);}catch(_e){}};document.addEventListener(\'pointerenter\',onIntent,true);document.addEventListener(\'focusin\',onIntent,true);if(!constrained){document.addEventListener(\'touchstart\',onIntent,{passive:true,capture:true});}})();';
    return (
        <Script
            id="cennik-intent-prefetch"
            strategy="lazyOnload"
            dangerouslySetInnerHTML={{
                __html: prefetchScript,
            }}
        />
    );
}
