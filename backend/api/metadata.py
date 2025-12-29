"""
API routes for metadata operations
"""

from fastapi import APIRouter, HTTPException, Query
from pathlib import Path
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import sys
import re

# Add backend to path for imports
backend_path = Path(__file__).parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from metadata.fetcher_manager import FetcherManager
from metadata.scrapers.anidb_scraper import AniDBScraper
from metadata.scrapers.thetvdb_scraper import TheTVDBScraper
from metadata.scrapers.theposterdb_scraper import ThePosterDBScraper
from metadata.scrapers.tmdb_scraper import TMDBScraper
from metadata.scrapers.imdb_scraper import IMDbScraper
from metadata.scrapers.tvmaze_scraper import TVMazeScraper
from metadata.scrapers.kitsu_scraper import KitsuScraper
from metadata.scrapers.ofdb_scraper import OfdbScraper
from metadata.scrapers.hdtrailers_scraper import HDTrailersScraper
from metadata.scrapers.musicbrainz_scraper import MusicBrainzScraper
from metadata.scrapers.discogs_scraper import DiscogsScraper
from metadata.scrapers.ebook_scraper import OpenLibraryScraper, GoodreadsScraper
from metadata.scrapers.myanimelist_scraper import MyAnimeListScraper
from metadata.scrapers.anilist_scraper import AniListScraper
from core.file_identifier import FileIdentifier
from utils.logger import logger

router = APIRouter(prefix="/api/metadata", tags=["metadata"])

# Initialize services
fetcher_manager = FetcherManager()
file_identifier = FileIdentifier()

# Register fetchers (in priority order)
# NOTE: Per client requirements, direct website scraping is prioritized over APIs
# Priority order: Lower number = higher priority
# - AniDB: Direct scraping (priority 10) - for anime
# - Kitsu: API (free, priority ~15) - for anime fallback
# - TheTVDB: Direct scraping prioritized, API fallback (priority 20) - for TV series
# - TVMaze: API (free, priority ~25) - for TV series fallback
# - TMDB: API (free, requires key, priority 30) - for movies/TV
# - OFDB: Scraping (priority 30) - German movie database
# - IMDb: Scraping (priority ~35) - for movies/TV fallback
# - HD-Trailers: Scraping (priority 45) - trailer URLs
# - ThePosterDB: API (free, priority 50) - for images only
# Anime scrapers (priority order)
fetcher_manager.register_fetcher(AniDBScraper())  # Priority 10 - Direct scraping
fetcher_manager.register_fetcher(KitsuScraper())  # Priority 15 - API
fetcher_manager.register_fetcher(AniListScraper())  # Priority 16 - GraphQL API
fetcher_manager.register_fetcher(MyAnimeListScraper())  # Priority 18 - API

# TV/Movie scrapers
fetcher_manager.register_fetcher(TheTVDBScraper())  # Priority 20 - Direct scraping prioritized
fetcher_manager.register_fetcher(TVMazeScraper())  # Priority 25 - API
fetcher_manager.register_fetcher(TMDBScraper())  # Priority 30 - Free API (requires key)
fetcher_manager.register_fetcher(OfdbScraper())  # Priority 30 - German movie database
fetcher_manager.register_fetcher(IMDbScraper())  # Priority 35 - Scraping

# Special purpose
fetcher_manager.register_fetcher(HDTrailersScraper())  # Priority 45 - Trailers
fetcher_manager.register_fetcher(ThePosterDBScraper())  # Priority 50 - Images only

# Music scrapers
fetcher_manager.register_fetcher(MusicBrainzScraper())  # Priority 20 - Music API
fetcher_manager.register_fetcher(DiscogsScraper())  # Priority 25 - Music API

# Ebook scrapers
fetcher_manager.register_fetcher(OpenLibraryScraper())  # Priority 20 - Ebooks API
fetcher_manager.register_fetcher(GoodreadsScraper())  # Priority 30 - Ebooks Scraping


class FetchMetadataRequest(BaseModel):
    """Request body for fetching metadata"""
    file_info: Dict[str, Any] = Field(..., description="File identification result")
    use_cache: bool = Field(default=True, description="Whether to use cached metadata")
    preferred_sources: Optional[List[str]] = Field(default=None, description="List of preferred source names")


@router.post("/fetch")
async def fetch_metadata(request: FetchMetadataRequest) -> Dict[str, Any]:
    """
    Fetch metadata for a file
    
    Args:
        request: Request body containing file_info, use_cache, and preferred_sources
        
    Returns:
        Metadata dictionary
    """
    try:
        file_info = request.file_info
        
        # Validate and normalize file_info structure
        # If file_path is provided but file hasn't been fully identified, re-identify it
        file_path = file_info.get('file_path') or file_info.get('path')
        if file_path:
            # Check if we need to re-identify (missing critical fields)
            needs_identification = (
                not file_info.get('parsed_info') or 
                not file_info.get('media_type') or
                not file_info.get('file_name')
            )
            
            if needs_identification:
                logger.info(f"Re-identifying file: {file_path}")
                try:
                    path = Path(file_path)
                    if path.exists():
                        identified = file_identifier.identify(path)
                        # Merge with existing file_info, keeping any additional fields
                        file_info = {**file_info, **identified}
                    else:
                        raise HTTPException(
                            status_code=404, 
                            detail=f"File not found: {file_path}. Please ensure the file exists."
                        )
                except Exception as e:
                    logger.warning(f"Error re-identifying file {file_path}: {e}")
                    # Continue with existing file_info if re-identification fails
        
        # Validate required fields
        if not file_info.get('media_type'):
            raise HTTPException(
                status_code=400,
                detail="File must be identified first. Missing 'media_type'. Please identify the file before fetching metadata."
            )
        
        parsed_info = file_info.get('parsed_info', {})
        if not parsed_info or not parsed_info.get('title'):
            # Try to extract title from file_name as fallback
            file_name = file_info.get('file_name') or file_info.get('name')
            if file_name:
                # Extract basic title from filename (remove extension and common patterns)
                title = Path(file_name).stem
                # Remove common quality/codec patterns
                title = re.sub(r'\s*\d{3,4}p\s*', ' ', title, flags=re.IGNORECASE)
                title = re.sub(r'\s*(BluRay|DVD|WEB|HDTV|x264|x265|h264|h265|AC3|DTS|AAC)\s*', ' ', title, flags=re.IGNORECASE)
                title = title.strip()
                if title:
                    if not parsed_info:
                        file_info['parsed_info'] = {}
                    file_info['parsed_info']['title'] = title
                    logger.info(f"Extracted title from filename: {title}")
        
        if not file_info.get('parsed_info', {}).get('title'):
            raise HTTPException(
                status_code=400,
                detail="Cannot fetch metadata: file title could not be determined. Please ensure the file has been properly identified."
            )
        
        logger.info(f"Fetching metadata for: {file_info.get('parsed_info', {}).get('title')} (type: {file_info.get('media_type')})")
        
        metadata = fetcher_manager.fetch_metadata(
            file_info,
            use_cache=request.use_cache,
            preferred_sources=request.preferred_sources
        )
        
        if not metadata:
            # Provide more helpful error message
            title = file_info.get('parsed_info', {}).get('title', 'Unknown')
            media_type = file_info.get('media_type', 'Unknown')
            raise HTTPException(
                status_code=404, 
                detail=f"Metadata not found for '{title}' ({media_type}). The metadata sources may not have information for this title, or there may be a network issue."
            )
        
        return {
            'success': True,
            'metadata': metadata
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching metadata: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("/fetch/file")
async def fetch_metadata_for_file(
    file_path: str,
    use_cache: bool = True,
    preferred_sources: Optional[List[str]] = Query(None, description="List of preferred source names (can be comma-separated string or multiple parameters)")
) -> Dict[str, Any]:
    """
    Identify file and fetch metadata
    
    Args:
        file_path: Path to the file
        use_cache: Whether to use cached metadata
        preferred_sources: List of preferred source names
        
    Returns:
        File info and metadata
    """
    try:
        path = Path(file_path)
        if not path.exists():
            raise HTTPException(status_code=404, detail=f"File not found: {file_path}")
        
        # Identify file
        file_info = file_identifier.identify(path)
        
        # Normalize preferred_sources - handle both list and comma-separated string
        normalized_preferred_sources = None
        if preferred_sources:
            if isinstance(preferred_sources, str):
                # Handle comma-separated string from query parameter
                normalized_preferred_sources = [s.strip() for s in preferred_sources.split(',') if s.strip()]
            elif isinstance(preferred_sources, list):
                normalized_preferred_sources = preferred_sources
        
        # Fetch metadata
        metadata = fetcher_manager.fetch_metadata(
            file_info,
            use_cache=use_cache,
            preferred_sources=normalized_preferred_sources
        )
        
        return {
            'success': True,
            'file_info': file_info,
            'metadata': metadata
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching metadata for file: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/fetch/batch")
async def fetch_metadata_batch(
    file_infos: List[Dict[str, Any]],
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """
    Fetch metadata for multiple files
    
    Args:
        file_infos: List of file identification results
        use_cache: Whether to use cached metadata
        
    Returns:
        List of results with metadata
    """
    try:
        results = fetcher_manager.fetch_batch(file_infos, use_cache=use_cache)
        return results
    except Exception as e:
        logger.error(f"Error fetching metadata batch: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search/imdb")
async def search_imdb(
    query: str,
    limit: int = 10
) -> Dict[str, Any]:
    """
    Search IMDb for movies and TV shows
    
    Args:
        query: Search query (title)
        limit: Maximum number of results to return
        
    Returns:
        Dictionary with list of search results
    """
    try:
        imdb_scraper = IMDbScraper()
        
        # Trim the query to remove leading/trailing spaces
        trimmed_query = query.strip()
        
        # Use the scraper's search method to get multiple results
        results = imdb_scraper._search_imdb_multiple(trimmed_query, limit)
        
        return {
            'success': True,
            'query': trimmed_query,
            'results': results,
            'count': len(results)
        }
    except Exception as e:
        logger.error(f"Error searching IMDb: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search/browse")
async def browse_search(
    query: str,
    media_type: str = Query("movie", regex="^(movie|tv|anime)$"),
    source: Optional[str] = Query(None, description="Specific source to search (tmdb, imdb, etc.)"),
    year: Optional[int] = Query(None),
    limit: int = Query(20, ge=1, le=100)
) -> Dict[str, Any]:
    """
    Browse/search for movies, TV shows, or anime across multiple sources (like TMM)
    
    Args:
        query: Search query (title)
        media_type: Type of media to search for (movie, tv, anime)
        source: Optional specific source to search (tmdb, imdb, etc.)
        year: Optional year filter
        limit: Maximum number of results per source
        
    Returns:
        Dictionary with search results from multiple sources
    """
    try:
        trimmed_query = query.strip()
        if not trimmed_query:
            raise HTTPException(status_code=400, detail="Search query cannot be empty")
        
        all_results = []
        
        # Search TMDB if source is None or tmdb
        if source is None or source.lower() == 'tmdb':
            try:
                tmdb_scraper = TMDBScraper()
                if media_type == 'movie':
                    tmdb_results = tmdb_scraper._search_movie(trimmed_query, year)
                    if tmdb_results:
                        all_results.append({
                            'source': 'tmdb',
                            'id': tmdb_results.get('id'),
                            'title': tmdb_results.get('title'),
                            'original_title': tmdb_results.get('original_title'),
                            'year': tmdb_results.get('release_date', '')[:4] if tmdb_results.get('release_date') else None,
                            'overview': tmdb_results.get('overview'),
                            'poster_url': f"https://image.tmdb.org/t/p/w500{tmdb_results.get('poster_path', '')}" if tmdb_results.get('poster_path') else None,
                            'backdrop_url': f"https://image.tmdb.org/t/p/original{tmdb_results.get('backdrop_path', '')}" if tmdb_results.get('backdrop_path') else None,
                            'vote_average': tmdb_results.get('vote_average'),
                            'media_type': 'movie'
                        })
                elif media_type == 'tv':
                    tmdb_results = tmdb_scraper._search_tv(trimmed_query, year)
                    if tmdb_results:
                        all_results.append({
                            'source': 'tmdb',
                            'id': tmdb_results.get('id'),
                            'title': tmdb_results.get('name'),
                            'original_title': tmdb_results.get('original_name'),
                            'year': tmdb_results.get('first_air_date', '')[:4] if tmdb_results.get('first_air_date') else None,
                            'overview': tmdb_results.get('overview'),
                            'poster_url': f"https://image.tmdb.org/t/p/w500{tmdb_results.get('poster_path', '')}" if tmdb_results.get('poster_path') else None,
                            'backdrop_url': f"https://image.tmdb.org/t/p/original{tmdb_results.get('backdrop_path', '')}" if tmdb_results.get('backdrop_path') else None,
                            'vote_average': tmdb_results.get('vote_average'),
                            'media_type': 'tv'
                        })
            except Exception as e:
                logger.warning(f"TMDB search failed: {e}")
        
        # Search IMDb if source is None or imdb
        if source is None or source.lower() == 'imdb':
            try:
                imdb_scraper = IMDbScraper()
                imdb_results = imdb_scraper._search_imdb_multiple(trimmed_query, limit)
                for result in imdb_results:
                    all_results.append({
                        'source': 'imdb',
                        'id': result.get('imdb_id'),
                        'title': result.get('title'),
                        'original_title': result.get('original_title'),
                        'year': result.get('year'),
                        'overview': result.get('plot'),
                        'poster_url': result.get('poster_url'),
                        'backdrop_url': None,
                        'vote_average': result.get('rating'),
                        'media_type': result.get('type', 'movie')
                    })
            except Exception as e:
                logger.warning(f"IMDb search failed: {e}")
        
        # Search TMDB API directly for more results (if API key is configured)
        if source is None or source.lower() == 'tmdb':
            try:
                from api.tmdb import _fetch_from_tmdb
                from utils.config import Config
                config = Config()
                api_key = config.get("tmdb_api_key")
                if api_key:
                    endpoint = "search/movie" if media_type == "movie" else "search/tv"
                    params = {"query": trimmed_query, "page": 1}
                    if year:
                        if media_type == "movie":
                            params["year"] = year
                        else:
                            params["first_air_date_year"] = year
                    
                    tmdb_data = _fetch_from_tmdb(endpoint, params)
                    for item in tmdb_data.get("results", [])[:limit]:
                        # Avoid duplicates
                        if not any(r.get('id') == item.get('id') and r.get('source') == 'tmdb' for r in all_results):
                            all_results.append({
                                'source': 'tmdb',
                                'id': item.get('id'),
                                'title': item.get('title') or item.get('name'),
                                'original_title': item.get('original_title') or item.get('original_name'),
                                'year': (item.get('release_date') or item.get('first_air_date', ''))[:4] if (item.get('release_date') or item.get('first_air_date')) else None,
                                'overview': item.get('overview'),
                                'poster_url': f"https://image.tmdb.org/t/p/w500{item.get('poster_path', '')}" if item.get('poster_path') else None,
                                'backdrop_url': f"https://image.tmdb.org/t/p/original{item.get('backdrop_path', '')}" if item.get('backdrop_path') else None,
                                'vote_average': item.get('vote_average'),
                                'media_type': media_type
                            })
            except Exception as e:
                logger.debug(f"TMDB API search failed (may not be configured): {e}")
        
        return {
            'success': True,
            'query': trimmed_query,
            'media_type': media_type,
            'results': all_results[:limit],
            'count': len(all_results)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in browse search: {e}")
        raise HTTPException(status_code=500, detail=str(e))