'use client';

/**
 * A script that runs while the page's HTML is parsed, before React starts.
 * When React renders it in the browser (a language switch remounts the root
 * layout) it is inert, so the type changes there to avoid React's warning.
 * See Next's guide "Preventing flash before hydration".
 */
export const InlineScript = ( { html }: { html: string } ) => (
	<script
		type={ typeof window === 'undefined' ? 'text/javascript' : 'text/plain' }
		suppressHydrationWarning
		dangerouslySetInnerHTML={ { __html: html } }
	/>
);
