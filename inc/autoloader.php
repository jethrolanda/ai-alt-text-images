<?php

defined( 'ABSPATH' ) || exit;

spl_autoload_register(
	function ( $class ) {
		$namespace = 'AATI\Plugin\\';

		if ( 0 !== strpos( $class, $namespace ) ) {
			return;
		}

		$class = substr( $class, strlen( $namespace ) );

		if ( ! preg_match( '/^[A-Za-z_][A-Za-z0-9_]*$/', $class ) ) {
			return;
		}

		$path = AATI_PLUGIN_DIR . 'includes' . DIRECTORY_SEPARATOR . strtolower( $class ) . '.class.php';

		if ( is_readable( $path ) ) {
			require_once $path;
		}
	}
);
