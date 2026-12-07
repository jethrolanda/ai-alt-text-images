<?php

namespace AATI\Plugin;

use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

defined( 'ABSPATH' ) || exit;

/**
 * Generates alt text through the configured WordPress AI Connector.
 */
class Ai_Connector {
	/**
	 * Connector instance.
	 *
	 * @var Ai_Connector|null
	 */
	private static $instance = null;

	/**
	 * Register the REST API hook.
	 */
	private function __construct() {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Get the connector instance.
	 *
	 * @return Ai_Connector
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Register the alt text generation route.
	 */
	public function register_routes() {
		register_rest_route(
			'aati/v1',
			'/media/(?P<id>\d+)/generate-alt-text',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'generate_alt_text' ),
				'permission_callback' => array( $this, 'can_generate_alt_text' ),
				'args'                => array(
					'id' => array(
						'sanitize_callback' => 'absint',
					),
				),
			)
		);
	}

	/**
	 * Check whether the current user can edit the attachment.
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return bool
	 */
	public function can_generate_alt_text( WP_REST_Request $request ) {
		return current_user_can( 'edit_post', absint( $request['id'] ) );
	}

	/**
	 * Generate alt text for an image attachment.
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return WP_REST_Response|WP_Error
	 */
	public function generate_alt_text( WP_REST_Request $request ) {
		$attachment_id = absint( $request['id'] );

		if ( ! wp_attachment_is_image( $attachment_id ) ) {
			return new WP_Error(
				'aati_invalid_image',
				__( 'The requested media item is not an image.', 'ai-alt-text-images' ),
				array( 'status' => 400 )
			);
		}

		if ( ! function_exists( 'wp_ai_client_prompt' ) ) {
			return new WP_Error(
				'aati_ai_client_unavailable',
				__(
					'WordPress AI Client is unavailable. Use a supported WordPress version and configure an AI Connector that supports image input.',
					'ai-alt-text-images'
				),
				array( 'status' => 503 )
			);
		}

		$image_path = get_attached_file( $attachment_id );

		if ( ! $image_path || ! is_readable( $image_path ) ) {
			return new WP_Error(
				'aati_image_unavailable',
				__( 'The image file could not be read.', 'ai-alt-text-images' ),
				array( 'status' => 400 )
			);
		}

		try {
			$result = wp_ai_client_prompt(
				__(
					'Generate concise, accessible alt text for this image. Describe its meaningful visual content, do not begin with "Image of" or "Picture of", and return only the alt text. Return an empty string if the image is purely decorative.',
					'ai-alt-text-images'
				)
			)
				->with_file( $image_path )
				->using_system_instruction(
					__(
						'You write concise, accurate alternative text for images, under 125 characters when possible. Do not invent details that are not visible. Return plain text only.',
						'ai-alt-text-images'
					)
				)
				->generate_text();
		} catch ( \Exception $exception ) {
			return new WP_Error(
				'aati_ai_generation_failed',
				$exception->getMessage(),
				array( 'status' => 500 )
			);
		}

		if ( is_wp_error( $result ) ) {
			return $result;
		}

		if ( ! is_string( $result ) ) {
			return new WP_Error(
				'aati_ai_empty_result',
				__( 'The AI connector did not return alt text.', 'ai-alt-text-images' ),
				array( 'status' => 502 )
			);
		}

		$alt_text = trim( sanitize_text_field( $result ) );
		$alt_text = trim( $alt_text, " \t\n\r\0\x0B\"'" );

		return rest_ensure_response( array( 'alt_text' => $alt_text ) );
	}
}
