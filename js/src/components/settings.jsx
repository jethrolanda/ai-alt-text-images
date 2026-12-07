import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	Modal,
	Notice,
	RadioControl,
	Spinner,
	TextControl,
} from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';

const MEDIA_PER_PAGE = 20;

const formatImageCount = ( count ) =>
	sprintf(
		/* translators: %d is the number of images. */
		_n( '%d image', '%d images', count, 'ai-alt-text-images' ),
		count
	);

const SparkleIcon = () => (
	<svg
		aria-hidden="true"
		focusable="false"
		height="18"
		viewBox="0 0 24 24"
		width="18"
	>
		<path
			d="M12 2.5 14 9.2 20.5 12 14 14.8 12 21.5 10 14.8 3.5 12 10 9.2 12 2.5Zm7 12.5.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"
			fill="currentColor"
		/>
	</svg>
);

const parseApiResponse = async ( response, fallbackMessage ) => {
	const data = await response.json();

	if ( ! response.ok ) {
		throw new Error( data.message || fallbackMessage );
	}

	return data;
};

export const SettingsPage = () => {
	const [ media, setMedia ] = useState( [] );
	const [ page, setPage ] = useState( 1 );
	const [ totalPages, setTotalPages ] = useState( 1 );
	const [ loading, setLoading ] = useState( true );
	const [ savingIds, setSavingIds ] = useState( [] );
	const [ generatingIds, setGeneratingIds ] = useState( [] );
	const [ bulkMode, setBulkMode ] = useState( 'empty' );
	const [ bulkStatus, setBulkStatus ] = useState( 'idle' );
	const [ bulkAttachmentIds, setBulkAttachmentIds ] = useState( [] );
	const [ bulkProgress, setBulkProgress ] = useState( {
		processed: 0,
		total: 0,
	} );
	const [ notice, setNotice ] = useState( null );
	const cancelBulkRef = useRef( false );

	const loadMedia = async ( requestedPage ) => {
		setLoading( true );
		setNotice( null );

		try {
			const response = await apiFetch( {
				path: `/wp/v2/media?media_type=image&per_page=${ MEDIA_PER_PAGE }&page=${ requestedPage }&_fields=id,title,source_url,alt_text,media_details`,
				parse: false,
			} );
			const total =
				Number( response.headers.get( 'X-WP-TotalPages' ) ) || 1;
			const items = await parseApiResponse(
				response,
				__( 'Unable to load media images.', 'ai-alt-text-images' )
			);

			if ( ! Array.isArray( items ) ) {
				throw new Error(
					__(
						'The media API returned an invalid response.',
						'ai-alt-text-images'
					)
				);
			}

			setMedia( items );
			setPage( requestedPage );
			setTotalPages( total );
		} catch ( error ) {
			setNotice( {
				status: 'error',
				message:
					error.message ||
					__( 'Unable to load media images.', 'ai-alt-text-images' ),
			} );
		} finally {
			setLoading( false );
		}
	};

	useEffect( () => {
		loadMedia( 1 );
	}, [] );

	const updateAltText = async ( item ) => {
		setSavingIds( ( ids ) => [ ...ids, item.id ] );
		setNotice( null );

		try {
			const updatedItem = await apiFetch( {
				path: `/wp/v2/media/${ item.id }`,
				method: 'POST',
				data: { alt_text: item.alt_text },
			} );

			setMedia( ( items ) =>
				items.map( ( mediaItem ) =>
					mediaItem.id === item.id
						? { ...mediaItem, alt_text: updatedItem.alt_text }
						: mediaItem
				)
			);
			setNotice( {
				status: 'success',
				message: __( 'Alt text updated.', 'ai-alt-text-images' ),
			} );
		} catch ( error ) {
			setNotice( {
				status: 'error',
				message:
					error.message ||
					__( 'Unable to save alt text.', 'ai-alt-text-images' ),
			} );
		} finally {
			setSavingIds( ( ids ) => ids.filter( ( id ) => id !== item.id ) );
		}
	};

	const updateDraft = ( id, altText ) => {
		setMedia( ( items ) =>
			items.map( ( item ) =>
				item.id === id ? { ...item, alt_text: altText } : item
			)
		);
	};

	const generateAltText = async ( item ) => {
		setGeneratingIds( ( ids ) => [ ...ids, item.id ] );
		setNotice( null );

		try {
			const result = await apiFetch( {
				path: `/aati/v1/media/${ item.id }/generate-alt-text`,
				method: 'POST',
			} );

			updateDraft( item.id, result.alt_text );
			setNotice( {
				status: 'success',
				message: __(
					'Suggestion ready. Review it, then save to update the image.',
					'ai-alt-text-images'
				),
			} );
		} catch ( error ) {
			setNotice( {
				status: 'error',
				message:
					error.message ||
					__( 'Unable to generate alt text.', 'ai-alt-text-images' ),
			} );
		} finally {
			setGeneratingIds( ( ids ) =>
				ids.filter( ( id ) => id !== item.id )
			);
		}
	};

	const scanBulkImages = async () => {
		setBulkStatus( 'scanning' );
		setNotice( null );

		try {
			const firstResponse = await apiFetch( {
				path: '/wp/v2/media?media_type=image&per_page=100&page=1&_fields=id,alt_text',
				parse: false,
			} );
			const mediaPageCount =
				Number( firstResponse.headers.get( 'X-WP-TotalPages' ) ) || 1;
			const attachmentIds = [];
			const collectEligibleImages = ( items ) => {
				items.forEach( ( item ) => {
					if (
						bulkMode === 'all' ||
						typeof item.alt_text !== 'string' ||
						item.alt_text.trim() === ''
					) {
						attachmentIds.push( item.id );
					}
				} );
			};

			const firstPageItems = await parseApiResponse(
				firstResponse,
				__( 'Unable to scan the media library.', 'ai-alt-text-images' )
			);

			if ( ! Array.isArray( firstPageItems ) ) {
				throw new Error(
					__(
						'The media API returned an invalid response.',
						'ai-alt-text-images'
					)
				);
			}

			collectEligibleImages( firstPageItems );

			for (
				let requestedPage = 2;
				requestedPage <= mediaPageCount;
				requestedPage++
			) {
				const response = await apiFetch( {
					path: `/wp/v2/media?media_type=image&per_page=100&page=${ requestedPage }&_fields=id,alt_text`,
				} );
				collectEligibleImages( response );
			}

			if ( attachmentIds.length === 0 ) {
				setBulkStatus( 'idle' );
				setNotice( {
					status: 'success',
					message: __(
						'No images need alt text for this option.',
						'ai-alt-text-images'
					),
				} );
				return;
			}

			setBulkAttachmentIds( attachmentIds );
			setBulkStatus( 'confirming' );
		} catch ( error ) {
			setBulkStatus( 'idle' );
			setNotice( {
				status: 'error',
				message:
					error.message ||
					__(
						'Unable to scan the media library.',
						'ai-alt-text-images'
					),
			} );
		}
	};

	const runBulkGeneration = async () => {
		const totalCount = bulkAttachmentIds.length;
		cancelBulkRef.current = false;
		setBulkStatus( 'running' );
		setBulkProgress( { processed: 0, total: totalCount } );
		setNotice( null );

		let savedCount = 0;
		let processedCount = 0;
		const failures = [];

		for ( const attachmentId of bulkAttachmentIds ) {
			if ( cancelBulkRef.current ) {
				break;
			}

			try {
				const result = await apiFetch( {
					path: `/aati/v1/media/${ attachmentId }/generate-alt-text`,
					method: 'POST',
				} );

				if ( ! result || typeof result.alt_text !== 'string' ) {
					throw new Error(
						__(
							'The AI connector returned an invalid response.',
							'ai-alt-text-images'
						)
					);
				}

				const updatedItem = await apiFetch( {
					path: `/wp/v2/media/${ attachmentId }`,
					method: 'POST',
					data: { alt_text: result.alt_text },
				} );

				updateDraft( attachmentId, updatedItem.alt_text );
				savedCount++;
			} catch ( error ) {
				failures.push(
					error.message ||
						sprintf(
							/* translators: %d is the media attachment ID. */
							__(
								'Unable to process image %d.',
								'ai-alt-text-images'
							),
							attachmentId
						)
				);
			}

			processedCount++;
			setBulkProgress( {
				processed: processedCount,
				total: bulkAttachmentIds.length,
			} );
		}

		const wasStopped =
			cancelBulkRef.current && processedCount < bulkAttachmentIds.length;
		setBulkStatus( 'idle' );
		setBulkAttachmentIds( [] );

		const status = failures.length || wasStopped ? 'warning' : 'success';
		const summary = sprintf(
			/* translators: %1$s is the count of updated images; %2$s is the count of failed images. */
			__( '%1$s updated; %2$s failed.', 'ai-alt-text-images' ),
			formatImageCount( savedCount ),
			formatImageCount( failures.length )
		);
		let message = wasStopped
			? sprintf(
					/* translators: %1$d is the count processed, %2$d is the total, and %3$s is the result summary. */
					__(
						'Stopped after processing %1$d of %2$d images. %3$s',
						'ai-alt-text-images'
					),
					processedCount,
					totalCount,
					summary
				)
			: sprintf(
					/* translators: %s is a summary of updated and failed images. */
					__( 'Bulk generation finished. %s', 'ai-alt-text-images' ),
					summary
				);

		if ( failures.length > 0 ) {
			message += ` ${ sprintf(
				/* translators: %s is the first image processing error. */
				__( 'First failure: %s', 'ai-alt-text-images' ),
				failures[ 0 ]
			) }`;
		}

		setNotice( { status, message } );
	};

	const isBulkLocked = bulkStatus !== 'idle';
	const hasRowActionInProgress =
		savingIds.length > 0 || generatingIds.length > 0;

	return (
		<div className="aati-settings">
			<header className="aati-settings__header">
				<h1>{ __( 'AI Alt Text Images', 'ai-alt-text-images' ) }</h1>
				<p>
					{ __(
						'Add alt text to media images. Generate a suggestion with AI, review it, then save it.',
						'ai-alt-text-images'
					) }
				</p>
			</header>

			{ notice && (
				<div className="aati-settings__notice">
					<Notice
						status={ notice.status }
						isDismissible
						onRemove={ () => setNotice( null ) }
					>
						{ notice.message }
					</Notice>
				</div>
			) }

			{ loading && media.length === 0 ? (
				<Spinner />
			) : (
				<>
					<section
						aria-labelledby="aati-bulk-heading"
						className="aati-settings__bulk"
					>
						<h2 id="aati-bulk-heading">
							{ __( 'Bulk generation', 'ai-alt-text-images' ) }
						</h2>
						<RadioControl
							label={ __(
								'Generate alt text for',
								'ai-alt-text-images'
							) }
							selected={ bulkMode }
							options={ [
								{
									label: __(
										'All images (replace current alt text)',
										'ai-alt-text-images'
									),
									value: 'all',
									disabled: isBulkLocked,
								},
								{
									label: __(
										'Only images missing alt text',
										'ai-alt-text-images'
									),
									value: 'empty',
									disabled: isBulkLocked,
								},
							] }
							onChange={ setBulkMode }
						/>
						<div className="aati-settings__bulk-actions">
							<Button
								variant="primary"
								disabled={
									isBulkLocked ||
									hasRowActionInProgress ||
									loading
								}
								isBusy={ bulkStatus === 'scanning' }
								onClick={ scanBulkImages }
							>
								{ __(
									'Review bulk generation',
									'ai-alt-text-images'
								) }
							</Button>
							<span className="aati-settings__bulk-help">
								{ __(
									'You will review the image count before generation starts.',
									'ai-alt-text-images'
								) }
							</span>
						</div>

						{ bulkStatus === 'scanning' && (
							<div
								className="aati-settings__bulk-status"
								role="status"
							>
								<Spinner />
								<span>
									{ __(
										'Checking your media library…',
										'ai-alt-text-images'
									) }
								</span>
							</div>
						) }

						{ bulkStatus === 'running' && (
							<div
								className="aati-settings__progress"
								role="status"
							>
								<p className="aati-settings__progress-label">
									{ sprintf(
										/* translators: %1$d is the number processed, %2$d is the total number of images. */
										__(
											'Generating and saving alt text: %1$d of %2$d',
											'ai-alt-text-images'
										),
										bulkProgress.processed,
										bulkProgress.total
									) }
								</p>
								<progress
									value={ bulkProgress.processed }
									max={ bulkProgress.total }
								/>
								<Button
									variant="secondary"
									onClick={ () => {
										cancelBulkRef.current = true;
									} }
								>
									{ __(
										'Stop after current image',
										'ai-alt-text-images'
									) }
								</Button>
							</div>
						) }
					</section>

					<table className="widefat striped aati-settings__table">
						<thead>
							<tr>
								<th scope="col">
									{ __( 'Image', 'ai-alt-text-images' ) }
								</th>
								<th scope="col">
									{ __( 'Alt text', 'ai-alt-text-images' ) }
								</th>
								<th scope="col">
									{ __( 'Actions', 'ai-alt-text-images' ) }
								</th>
							</tr>
						</thead>
						<tbody>
							{ media.map( ( item ) => {
								const imageUrl =
									item.media_details?.sizes?.thumbnail
										?.source_url || item.source_url;
								const isSaving = savingIds.includes( item.id );
								const isGenerating = generatingIds.includes(
									item.id
								);
								const isBusy =
									isSaving || isGenerating || isBulkLocked;

								return (
									<tr key={ item.id }>
										<td>
											<img
												src={ imageUrl }
												alt=""
												className="aati-settings__thumbnail"
											/>
										</td>
										<td>
											<TextControl
												label={ sprintf(
													/* translators: %s is the image title. */
													__(
														'Alt text for %s',
														'ai-alt-text-images'
													),
													item.title?.rendered ||
														__(
															'image',
															'ai-alt-text-images'
														)
												) }
												hideLabelFromVision
												value={ item.alt_text || '' }
												disabled={ isBusy }
												onChange={ ( value ) =>
													updateDraft(
														item.id,
														value
													)
												}
											/>
										</td>
										<td>
											<div className="aati-settings__row-actions">
												<Button
													variant="primary"
													disabled={ isBusy }
													isBusy={ isSaving }
													onClick={ () =>
														updateAltText( item )
													}
												>
													{ __(
														'Save alt text',
														'ai-alt-text-images'
													) }
												</Button>
												<Button
													variant="secondary"
													disabled={ isBusy }
													isBusy={ isGenerating }
													onClick={ () =>
														generateAltText( item )
													}
													className="aati-settings__generate-button"
												>
													<SparkleIcon />
													{ __(
														'Generate with AI',
														'ai-alt-text-images'
													) }
												</Button>
											</div>
										</td>
									</tr>
								);
							} ) }
							{ ! loading && media.length === 0 && (
								<tr>
									<td colSpan="3">
										{ __(
											'No media images found.',
											'ai-alt-text-images'
										) }
									</td>
								</tr>
							) }
						</tbody>
					</table>

					{ loading && media.length > 0 && <Spinner /> }

					{ totalPages > 1 && (
						<div className="aati-settings__pagination">
							<Button
								variant="secondary"
								disabled={
									loading || isBulkLocked || page <= 1
								}
								onClick={ () => loadMedia( page - 1 ) }
							>
								{ __( 'Previous', 'ai-alt-text-images' ) }
							</Button>
							<span>
								{ sprintf(
									/* translators: %1$d is the current page, %2$d is the total number of pages. */
									__(
										'Page %1$d of %2$d',
										'ai-alt-text-images'
									),
									page,
									totalPages
								) }
							</span>
							<Button
								variant="secondary"
								disabled={
									loading ||
									isBulkLocked ||
									page >= totalPages
								}
								onClick={ () => loadMedia( page + 1 ) }
							>
								{ __( 'Next', 'ai-alt-text-images' ) }
							</Button>
						</div>
					) }

					{ bulkStatus === 'confirming' && (
						<Modal
							title={ sprintf(
								/* translators: %d is the number of images selected for bulk generation. */
								__(
									'Generate alt text for %d images?',
									'ai-alt-text-images'
								),
								bulkAttachmentIds.length
							) }
							onRequestClose={ () => {
								setBulkStatus( 'idle' );
								setBulkAttachmentIds( [] );
							} }
						>
							<div className="aati-settings__modal-copy">
								<p>
									{ sprintf(
										/* translators: %d is the number of images selected for bulk generation. */
										__(
											'This will generate and save alt text for %d images.',
											'ai-alt-text-images'
										),
										bulkAttachmentIds.length
									) }
								</p>
								{ bulkMode === 'all' && (
									<p>
										{ __(
											'Existing alt text may be replaced, including with an empty value if an image is decorative.',
											'ai-alt-text-images'
										) }
									</p>
								) }
								<p>
									{ __(
										'Images will be sent to your connected AI provider, and charges may apply.',
										'ai-alt-text-images'
									) }
								</p>
							</div>
							<div className="aati-settings__modal-actions">
								<Button
									variant="secondary"
									onClick={ () => {
										setBulkStatus( 'idle' );
										setBulkAttachmentIds( [] );
									} }
								>
									{ __( 'Cancel', 'ai-alt-text-images' ) }
								</Button>
								<Button
									variant="primary"
									onClick={ runBulkGeneration }
								>
									{ __(
										'Generate and save',
										'ai-alt-text-images'
									) }
								</Button>
							</div>
						</Modal>
					) }
				</>
			) }
		</div>
	);
};
