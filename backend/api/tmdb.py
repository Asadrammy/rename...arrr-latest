"""
TMDB helper API endpoints used by the Episodes browser
"""

from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query
import requests

from utils.config import Config
from utils.logger import logger

router = APIRouter(prefix="/api/tmdb", tags=["tmdb"])

BASE_URL = "https://api.themoviedb.org/3"
IMAGE_BASE_URL = "https://image.tmdb.org/t/p/original"


def _get_configured_api_key() -> str:
    config = Config()
    api_key = config.get("tmdb_api_key")
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="TMDB API key is not configured. Enter it under Settings > General."
        )
    return api_key


def _build_image_url(path: Optional[str]) -> Optional[str]:
    if not path:
        return None
    return f"{IMAGE_BASE_URL}{path}"


def _fetch_from_tmdb(endpoint: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    api_key = _get_configured_api_key()
    query_params = {"api_key": api_key}
    if params:
        query_params.update(params)

    url = f"{BASE_URL.rstrip('/')}/{endpoint.lstrip('/')}"
    try:
        response = requests.get(url, params=query_params, timeout=10)
        response.raise_for_status()
        return response.json()
    except requests.HTTPError as exc:
        status_code = exc.response.status_code if exc.response else 502
        detail = exc.response.text if exc.response else str(exc)
        logger.debug(f"TMDB HTTP error {status_code}: {detail}")
        raise HTTPException(
            status_code=status_code if 100 <= status_code < 600 else 502,
            detail=detail or "TMDB API returned an error."
        )
    except requests.RequestException as exc:
        logger.error(f"TMDB request failed: {exc}")
        raise HTTPException(status_code=502, detail="Unable to reach TMDB API. Check your network or API key.")


def _normalize_search_item(item: Dict[str, Any], media_type: str) -> Dict[str, Any]:
    return {
        "id": item.get("id"),
        "title": item.get("name") or item.get("title"),
        "original_title": item.get("original_name") or item.get("original_title"),
        "overview": item.get("overview"),
        "poster_url": _build_image_url(item.get("poster_path")),
        "backdrop_url": _build_image_url(item.get("backdrop_path")),
        "first_air_date": item.get("first_air_date") or item.get("release_date"),
        "media_type": media_type,
        "vote_average": item.get("vote_average"),
        "popularity": item.get("popularity"),
    }


def _normalize_season(season: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": season.get("id"),
        "season_number": season.get("season_number"),
        "name": season.get("name"),
        "overview": season.get("overview"),
        "air_date": season.get("air_date"),
        "episode_count": season.get("episode_count"),
        "poster_url": _build_image_url(season.get("poster_path")),
        "season_order": season.get("season_number"),
    }


def _normalize_episode(episode: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": episode.get("id"),
        "episode_number": episode.get("episode_number"),
        "title": episode.get("name"),
        "overview": episode.get("overview"),
        "air_date": episode.get("air_date"),
        "runtime": episode.get("runtime"),
        "vote_average": episode.get("vote_average"),
        "still_url": _build_image_url(episode.get("still_path")),
        "production_code": episode.get("production_code"),
    }


@router.get("/search")
async def search_tmdb(
    query: str = Query(..., min_length=1),
    media_type: str = Query("tv", regex="^(tv|movie)$"),
    language: str = Query("en-US"),
    year: Optional[int] = Query(None),
    page: int = Query(1, ge=1)
) -> Dict[str, Any]:
    """
    Search TMDB for movies or TV series titles
    """
    endpoint = "search/tv" if media_type == "tv" else "search/movie"
    params: Dict[str, Any] = {
        "query": query.strip(),
        "language": language,
        "page": page,
    }
    if year:
        if media_type == "movie":
            params["year"] = year
        else:
            params["first_air_date_year"] = year

    data = _fetch_from_tmdb(endpoint, params=params)
    results = [ _normalize_search_item(item, media_type) for item in data.get("results", []) ]

    return {
        "success": True,
        "query": query.strip(),
        "total_results": data.get("total_results", len(results)),
        "total_pages": data.get("total_pages", 0),
        "results": results,
    }


@router.get("/tv/{tv_id}")
async def get_tv_show(
    tv_id: int,
    language: str = Query("en-US")
) -> Dict[str, Any]:
    """
    Get TMDB TV show details, including seasons
    """
    data = _fetch_from_tmdb(f"tv/{tv_id}", params={"language": language})
    show = {
        "id": data.get("id"),
        "title": data.get("name"),
        "original_title": data.get("original_name"),
        "overview": data.get("overview"),
        "status": data.get("status"),
        "first_air_date": data.get("first_air_date"),
        "last_air_date": data.get("last_air_date"),
        "episode_run_time": data.get("episode_run_time"),
        "poster_url": _build_image_url(data.get("poster_path")),
        "backdrop_url": _build_image_url(data.get("backdrop_path")),
        "networks": [network.get("name") for network in data.get("networks", []) if network.get("name")],
        "seasons": [ _normalize_season(season) for season in sorted(data.get("seasons", []), key=lambda s: s.get("season_number", 0)) ],
        "total_seasons": data.get("number_of_seasons"),
        "total_episodes": data.get("number_of_episodes"),
    }
    return show


@router.get("/tv/{tv_id}/season/{season_number}")
async def get_tv_season_details(
    tv_id: int,
    season_number: int,
    language: str = Query("en-US")
) -> Dict[str, Any]:
    """
    Get TMDB season details and episode list
    """
    data = _fetch_from_tmdb(
        f"tv/{tv_id}/season/{season_number}",
        params={"language": language}
    )
    season = {
        "id": data.get("id"),
        "season_number": data.get("season_number"),
        "title": data.get("name"),
        "overview": data.get("overview"),
        "poster_url": _build_image_url(data.get("poster_path")),
        "episodes": [ _normalize_episode(ep) for ep in data.get("episodes", []) ],
        "episode_count": data.get("episode_count"),
        "air_date": data.get("air_date"),
    }
    return season

