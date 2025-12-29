"""
Metadata scrapers package
All scrapers inherit from BaseFetcher
"""

from .anidb_scraper import AniDBScraper
from .anilist_scraper import AniListScraper
from .myanimelist_scraper import MyAnimeListScraper
from .kitsu_scraper import KitsuScraper
from .thetvdb_scraper import TheTVDBScraper
from .tvmaze_scraper import TVMazeScraper
from .tmdb_scraper import TMDBScraper
from .imdb_scraper import IMDbScraper
from .ofdb_scraper import OfdbScraper
from .hdtrailers_scraper import HDTrailersScraper
from .theposterdb_scraper import ThePosterDBScraper
from .musicbrainz_scraper import MusicBrainzScraper
from .discogs_scraper import DiscogsScraper
from .ebook_scraper import OpenLibraryScraper, GoodreadsScraper

__all__ = [
    'AniDBScraper',
    'AniListScraper',
    'MyAnimeListScraper',
    'KitsuScraper',
    'TheTVDBScraper',
    'TVMazeScraper',
    'TMDBScraper',
    'IMDbScraper',
    'OfdbScraper',
    'HDTrailersScraper',
    'ThePosterDBScraper',
    'MusicBrainzScraper',
    'DiscogsScraper',
    'OpenLibraryScraper',
    'GoodreadsScraper',
]
