import { MessageType } from '../types/MessageType';

const KEYS = new Map< string, string >(
	Object.entries( MessageType ).map( ( [ key, text ] ) => [ text, key ] )
);

/** The translation key (in `Notices`) of a message from the engine or the app. */
export const noticeKey = ( message: MessageType ): string =>
	KEYS.get( message ) ?? message;
