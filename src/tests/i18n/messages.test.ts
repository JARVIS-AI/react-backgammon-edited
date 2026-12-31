import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import fa from '../../../messages/fa.json';
import { MessageType } from '../../types';

type Tree = { [ key: string ]: string | Tree };

const flatten = ( tree: Tree, prefix = '' ): Record< string, string > =>
	Object.entries( tree ).reduce(
		( all, [ key, value ] ) => ( {
			...all,
			...( typeof value === 'string'
				? { [ prefix + key ]: value }
				: flatten( value, `${ prefix }${ key }.` ) ),
		} ),
		{}
	);

/** The names a message expects: {name}, {count, plural, …}, not its branches. */
const placeholders = ( message: string ) =>
	[
		...new Set(
			[
				...message.matchAll(
					/(?<!\b(?:one|other|light)\s)\{(\w+)(?=\}|,)/g
				),
			].map( ( m ) => m[ 1 ] )
		),
	].sort();

const english = flatten( en );
const persian = flatten( fa );

describe( 'the message files', () => {
	it( 'have the same keys in English and Persian', () => {
		expect( Object.keys( persian ).sort() ).toEqual(
			Object.keys( english ).sort()
		);
	} );

	it( 'expect the same values in English and Persian', () => {
		for ( const key of Object.keys( english ) ) {
			expect( [ key, placeholders( persian[ key ] ) ] ).toEqual( [
				key,
				placeholders( english[ key ] ),
			] );
		}
	} );

	it( 'word every notice of the engine exactly as the engine does', () => {
		expect( ( en as Tree ).Notices ).toEqual( { ...MessageType } );
	} );
} );
