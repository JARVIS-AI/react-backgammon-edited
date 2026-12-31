'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '../i18n/navigation';
import type { RoomView } from '../server/rooms';
import { Button } from './primitives/Button';

/** The host waits here: the code and the link to send to a friend. */
export const RoomLobby = ( { room }: { room: RoomView } ) => {
	const t = useTranslations( 'Room.lobby' );
	const [ copied, setCopied ] = useState( false );
	const link =
		typeof window === 'undefined'
			? `/room/${ room.code }`
			: `${ window.location.origin }/room/${ room.code }`;
	const copy = async () => {
		try {
			await navigator.clipboard.writeText( link );
			setCopied( true );
		} catch {
			setCopied( false );
		}
	};
	return (
		<section className="mx-auto w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-raised">
			<h1 className="mb-1 font-display text-2xl font-semibold">
				{ t( 'title' ) }
			</h1>
			<p className="mb-5 text-sm text-muted">{ t( 'description' ) }</p>
			<p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
				{ t( 'codeLabel' ) }
			</p>
			<p className="mb-4 font-mono text-4xl font-semibold tracking-[0.2em]">
				{ room.code }
			</p>
			<p
				dir="ltr"
				className="mb-2 break-all rounded-control border border-line bg-canvas px-3 py-2 text-sm"
			>
				{ link }
			</p>
			<div className="mb-5 flex flex-wrap gap-2">
				<Button
					variant="primary"
					className="min-h-11 sm:min-h-9"
					onClick={ copy }
				>
					{ copied ? t( 'copied' ) : t( 'copy' ) }
				</Button>
				<Link
					href="/"
					className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-medium hover:bg-canvas sm:min-h-9"
				>
					{ t( 'cancel' ) }
				</Link>
			</div>
			<p role="status" className="text-sm text-muted">
				{ t( 'waiting' ) }
			</p>
		</section>
	);
};
