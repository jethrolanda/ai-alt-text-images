import domReady from '@wordpress/dom-ready';
import { createRoot } from '@wordpress/element';
import { SettingsPage } from './components/settings';
import './style.scss';

domReady( () => {
	const root = createRoot( document.getElementById( 'aati-admin-app' ) );

	root.render( <SettingsPage /> );
} );
