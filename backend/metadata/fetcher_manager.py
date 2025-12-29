"""
Fetcher Manager - Coordinates all metadata fetchers
Prioritizes scraping over APIs
"""

from typing import Dict, Optional, Any, List
from pathlib import Path

from metadata.base_fetcher import BaseFetcher
from utils.logger import logger
from utils.database import Database


class FetcherManager:
    """Manages all metadata fetchers and coordinates fetching"""
    
    def __init__(self):
        self.fetchers: List[BaseFetcher] = []
        self.db = Database()
        self.logger = logger
    
    def register_fetcher(self, fetcher: BaseFetcher):
        """Register a metadata fetcher"""
        self.fetchers.append(fetcher)
        # Sort by priority (lower = higher priority)
        self.fetchers.sort(key=lambda f: f.get_priority())
        self.logger.info(f"Registered fetcher: {fetcher.name} (priority: {fetcher.get_priority()})")
    
    def fetch_metadata(
        self,
        file_info: Dict[str, Any],
        use_cache: bool = True,
        preferred_sources: Optional[List[str]] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Fetch metadata for a file
        
        Args:
            file_info: File identification result
            use_cache: Whether to use cached metadata
            preferred_sources: List of preferred source names (optional)
            
        Returns:
            Metadata dictionary or None if not found
        """
        # Check cache first
        if use_cache:
            cached = self._get_cached_metadata(file_info)
            if cached:
                self.logger.info(f"Using cached metadata for {file_info.get('file_name')}")
                return cached
        
        # Get applicable fetchers
        applicable_fetchers = [f for f in self.fetchers if f.can_fetch(file_info)]
        
        # Filter by preferred sources if specified
        if preferred_sources:
            # Normalize preferred sources to lowercase for comparison
            preferred_lower = [s.lower().strip() for s in preferred_sources if s]
            self.logger.info(f"Filtering fetchers by preferred sources: {preferred_lower}")
            applicable_fetchers = [
                f for f in applicable_fetchers
                if f.name.lower() in preferred_lower
            ]
            self.logger.info(f"Filtered to {len(applicable_fetchers)} fetcher(s): {[f.name for f in applicable_fetchers]}")
        
        if not applicable_fetchers:
            media_type = file_info.get('media_type', 'unknown')
            self.logger.warning(f"No fetchers available for media type: {media_type}")
            if preferred_sources:
                self.logger.warning(f"Preferred sources were: {preferred_sources}, but no matching fetchers found")
            self.logger.debug(f"Available fetchers: {[f.name for f in self.fetchers]}")
            self.logger.debug(f"File info: {file_info.get('parsed_info', {})}")
            return None
        
        # Try each fetcher in priority order with retry logic
        last_error = None
        main_metadata = None
        
        # First pass: Get main metadata (title, plot, etc.)
        for fetcher in applicable_fetchers:
            max_retries = 2
            for attempt in range(max_retries):
                try:
                    self.logger.info(f"Trying {fetcher.name} for {file_info.get('file_name')} (attempt {attempt + 1}/{max_retries})")
                    metadata = fetcher.fetch(file_info)
                    
                    if metadata:
                        # Normalize metadata
                        normalized = fetcher.normalize_metadata(metadata)
                        normalized['source'] = fetcher.name
                        
                        # If this is the first successful metadata with a title, save it
                        if main_metadata is None and normalized.get('title'):
                            main_metadata = normalized
                            self.logger.info(f"Got main metadata from {fetcher.name}")
                            break  # Got main metadata, move to image fetching
                    
                except (ConnectionError, OSError) as e:
                    # Handle DNS errors, network errors, etc.
                    last_error = e
                    error_str = str(e)
                    if 'getaddrinfo failed' in error_str or 'NameResolutionError' in error_str:
                        self.logger.debug(f"Network/DNS error from {fetcher.name} (attempt {attempt + 1}): {e}")
                    else:
                        self.logger.warning(f"Connection error from {fetcher.name} (attempt {attempt + 1}): {e}")
                    if attempt < max_retries - 1:
                        import time
                        time.sleep(1 * (attempt + 1))  # Exponential backoff
                        continue
                    break
                except Exception as e:
                    last_error = e
                    # Only log as warning if it's not a common network issue
                    error_str = str(e)
                    if 'timeout' in error_str.lower() or 'connection' in error_str.lower():
                        self.logger.debug(f"Network issue from {fetcher.name}: {e}")
                    else:
                        self.logger.warning(f"Error fetching from {fetcher.name}: {e}")
                    break  # Don't retry for non-connection errors
            
            # If we got main metadata, break from outer loop
            if main_metadata:
                break
        
        # Second pass: Try to get images and trailers if we don't have them
        if main_metadata and not (main_metadata.get('poster_url') and main_metadata.get('fanart_url')):
            self.logger.info("Main metadata found but missing images, trying image-only fetchers...")
            for fetcher in applicable_fetchers:
                # Skip if this is the same fetcher that gave us main metadata
                if main_metadata.get('source') == fetcher.name:
                    continue
                
                try:
                    image_metadata = fetcher.fetch(file_info)
                    if image_metadata:
                        normalized = fetcher.normalize_metadata(image_metadata)
                        # Merge image URLs
                        if normalized.get('poster_url') and not main_metadata.get('poster_url'):
                            main_metadata['poster_url'] = normalized.get('poster_url')
                            self.logger.info(f"Got poster URL from {fetcher.name}")
                        if normalized.get('fanart_url') and not main_metadata.get('fanart_url'):
                            main_metadata['fanart_url'] = normalized.get('fanart_url')
                            self.logger.info(f"Got fanart URL from {fetcher.name}")
                        if normalized.get('banner_url') and not main_metadata.get('banner_url'):
                            main_metadata['banner_url'] = normalized.get('banner_url')
                        if normalized.get('thumb_url') and not main_metadata.get('thumb_url'):
                            main_metadata['thumb_url'] = normalized.get('thumb_url')
                        
                        # Merge trailer URLs
                        if normalized.get('trailer_urls'):
                            existing_trailers = main_metadata.get('trailer_urls', [])
                            new_trailers = normalized.get('trailer_urls', [])
                            # Combine and remove duplicates
                            combined = list(set(existing_trailers + new_trailers))
                            main_metadata['trailer_urls'] = combined
                            main_metadata['trailer_count'] = len(combined)
                            if new_trailers:
                                self.logger.info(f"Got {len(new_trailers)} trailer URLs from {fetcher.name}")
                        
                        # If we have both poster and fanart, we're done
                        if main_metadata.get('poster_url') and main_metadata.get('fanart_url'):
                            break
                except Exception as e:
                    self.logger.debug(f"Error fetching images from {fetcher.name}: {e}")
                    continue
        
        # Third pass: Try to get trailers even if we have images
        if main_metadata and not main_metadata.get('trailer_urls'):
            self.logger.info("Main metadata found but missing trailers, trying trailer fetchers...")
            for fetcher in applicable_fetchers:
                # Only try trailer-specific fetchers
                if fetcher.name != 'hdtrailers':
                    continue
                
                try:
                    trailer_metadata = fetcher.fetch(file_info)
                    if trailer_metadata:
                        normalized = fetcher.normalize_metadata(trailer_metadata)
                        if normalized.get('trailer_urls'):
                            main_metadata['trailer_urls'] = normalized.get('trailer_urls')
                            main_metadata['trailer_count'] = normalized.get('trailer_count', len(normalized.get('trailer_urls', [])))
                            self.logger.info(f"Got {len(normalized.get('trailer_urls', []))} trailer URLs from {fetcher.name}")
                            break
                except Exception as e:
                    self.logger.debug(f"Error fetching trailers from {fetcher.name}: {e}")
                    continue
        
        if main_metadata:
            # Cache the result
            self._cache_metadata(file_info, main_metadata)
            self.logger.info(f"Successfully fetched metadata from {main_metadata.get('source', 'unknown')}")
            return main_metadata
        
        file_name = file_info.get('file_name', file_info.get('file_path', 'unknown'))
        self.logger.warning(f"Failed to fetch metadata from all sources for {file_name}")
        self.logger.debug(f"Tried {len(applicable_fetchers)} fetcher(s): {[f.name for f in applicable_fetchers]}")
        if last_error:
            error_str = str(last_error)
            if 'getaddrinfo failed' in error_str or 'NameResolutionError' in error_str:
                self.logger.debug(f"Network/DNS issue detected - check internet connectivity")
            elif 'timeout' in error_str.lower():
                self.logger.debug(f"Timeout error - network may be slow or service unavailable")
            else:
                self.logger.debug(f"Last error: {last_error}")
        return None
    
    def fetch_batch(
        self,
        file_infos: List[Dict[str, Any]],
        use_cache: bool = True,
        max_concurrent: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Fetch metadata for multiple files with improved error handling
        
        Args:
            file_infos: List of file identification results
            use_cache: Whether to use cached metadata
            max_concurrent: Maximum concurrent fetches (for future async implementation)
        """
        results = []
        successful = 0
        failed = 0
        
        for file_info in file_infos:
            try:
                metadata = self.fetch_metadata(file_info, use_cache)
                results.append({
                    'file_info': file_info,
                    'metadata': metadata,
                    'success': metadata is not None
                })
                if metadata:
                    successful += 1
                else:
                    failed += 1
            except Exception as e:
                self.logger.error(f"Error in batch fetch for {file_info.get('file_name')}: {e}")
                results.append({
                    'file_info': file_info,
                    'metadata': None,
                    'success': False,
                    'error': str(e)
                })
                failed += 1
        
        self.logger.info(f"Batch fetch complete: {successful} successful, {failed} failed out of {len(file_infos)} files")
        return results
    
    def _get_cached_metadata(self, file_info: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Get cached metadata from database"""
        try:
            parsed = file_info.get('parsed_info', {})
            title = parsed.get('title')
            year = parsed.get('year')
            
            if not title:
                return None
            
            # Try to find in cache by title and year
            cached = self.db.get_cached_media(file_info['file_path'])
            if cached and cached.get('metadata_json'):
                import json
                metadata = json.loads(cached['metadata_json'])
                if metadata.get('metadata'):
                    return metadata.get('metadata')
        except Exception as e:
            self.logger.warning(f"Error getting cached metadata: {e}")
        
        return None
    
    def _cache_metadata(self, file_info: Dict[str, Any], metadata: Dict[str, Any]):
        """Cache metadata in database"""
        try:
            parsed = file_info.get('parsed_info', {})
            self.db.cache_media(
                file_path=file_info['file_path'],
                media_type=file_info.get('media_type'),
                title=parsed.get('title') or metadata.get('title'),
                year=parsed.get('year') or metadata.get('year'),
                season=parsed.get('season'),
                episode=parsed.get('episode'),
                metadata={'metadata': metadata, 'file_info': file_info},
                file_hash=file_info.get('file_hash')
            )
        except Exception as e:
            self.logger.warning(f"Error caching metadata: {e}")

