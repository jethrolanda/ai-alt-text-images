<?php
defined( 'ABSPATH' ) || exit;

/**
 * Main plugin class.
 */
class AI_Alt_Text_Images {
	/**
	 * Plugin instance.
	 *
	 * @var AI_Alt_Text_Images|null
	 */
	private static $instance = null;

	/**
	 * Register the plugin components.
	 */
	private function __construct() {
		AATI\Plugin\Menu::instance();
		AATI\Plugin\Scripts::instance();
		AATI\Plugin\Ai_Connector::instance();
	}

	/**
	 * Get the plugin instance.
	 *
	 * @return AI_Alt_Text_Images
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}
}
