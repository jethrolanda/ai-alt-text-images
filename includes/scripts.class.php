<?php

namespace AATI\Plugin;

defined( 'ABSPATH' ) || exit;

/**
 * Enqueues the admin application assets.
 */
class Scripts {
	/**
	 * Scripts instance.
	 *
	 * @var Scripts|null
	 */
	private static $instance = null;

	/**
	 * Register the admin enqueue hook.
	 */
	private function __construct() {
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
	}

	/**
	 * Get the scripts instance.
	 *
	 * @return Scripts
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Enqueue assets for the plugin admin page.
	 *
	 * @param string $hook_suffix Current admin page hook.
	 */
	public function enqueue_admin_assets( $hook_suffix ) {
		$screen = get_current_screen();

		if (
			'tools_page_ai-alt-text-images' !== $hook_suffix ||
			! $screen ||
			'tools_page_ai-alt-text-images' !== $screen->id
		) {
			return;
		}

		$asset_file = include AATI_PLUGIN_DIR . 'js/build/index.asset.php';

		wp_enqueue_style(
			'ai-alt-text-images-admin',
			AATI_PLUGIN_URL . 'js/build/style-index.css',
			array(),
			$asset_file['version']
		);
		wp_style_add_data( 'ai-alt-text-images-admin', 'rtl', 'replace' );

		wp_enqueue_script(
			'ai-alt-text-images-admin',
			AATI_PLUGIN_URL . 'js/build/index.js',
			$asset_file['dependencies'],
			$asset_file['version'],
			true
		);
		wp_set_script_translations(
			'ai-alt-text-images-admin',
			'ai-alt-text-images',
			AATI_PLUGIN_DIR . 'languages'
		);
	}
}
