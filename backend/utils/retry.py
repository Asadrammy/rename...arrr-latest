"""
Retry utilities for handling network failures and transient errors
"""

import time
import random
from typing import Callable, TypeVar, Optional, List
from functools import wraps
from utils.logger import logger

T = TypeVar('T')


class RetryError(Exception):
    """Exception raised when all retry attempts fail"""
    pass


def retry_with_backoff(
    max_attempts: int = 3,
    initial_delay: float = 1.0,
    max_delay: float = 60.0,
    exponential_base: float = 2.0,
    jitter: bool = True,
    retryable_exceptions: Optional[List[type]] = None
):
    """
    Decorator for retrying functions with exponential backoff
    
    Args:
        max_attempts: Maximum number of retry attempts
        initial_delay: Initial delay in seconds
        max_delay: Maximum delay in seconds
        exponential_base: Base for exponential backoff
        jitter: Whether to add random jitter to delays
        retryable_exceptions: List of exception types to retry on
    """
    if retryable_exceptions is None:
        retryable_exceptions = [Exception]
    
    def decorator(func: Callable[..., T]) -> Callable[..., T]:
        @wraps(func)
        def wrapper(*args, **kwargs) -> T:
            delay = initial_delay
            last_exception = None
            
            for attempt in range(max_attempts):
                try:
                    return func(*args, **kwargs)
                except tuple(retryable_exceptions) as e:
                    last_exception = e
                    
                    if attempt < max_attempts - 1:
                        # Calculate delay with exponential backoff
                        if jitter:
                            # Add random jitter (0-50% of delay)
                            jitter_amount = delay * random.uniform(0, 0.5)
                            actual_delay = delay + jitter_amount
                        else:
                            actual_delay = delay
                        
                        actual_delay = min(actual_delay, max_delay)
                        
                        logger.warning(
                            f"Attempt {attempt + 1}/{max_attempts} failed for {func.__name__}: {e}. "
                            f"Retrying in {actual_delay:.2f}s..."
                        )
                        
                        time.sleep(actual_delay)
                        delay *= exponential_base
                    else:
                        logger.error(
                            f"All {max_attempts} attempts failed for {func.__name__}: {e}"
                        )
            
            raise RetryError(f"Function {func.__name__} failed after {max_attempts} attempts") from last_exception
        
        return wrapper
    return decorator


def retry_on_network_error(
    max_attempts: int = 3,
    initial_delay: float = 1.0
):
    """
    Decorator specifically for network operations
    Retries on common network exceptions
    """
    import requests
    import urllib3.exceptions
    
    network_exceptions = (
        requests.exceptions.ConnectionError,
        requests.exceptions.Timeout,
        requests.exceptions.RequestException,
        urllib3.exceptions.HTTPError,
        OSError,  # Network-related OS errors
    )
    
    return retry_with_backoff(
        max_attempts=max_attempts,
        initial_delay=initial_delay,
        retryable_exceptions=list(network_exceptions)
    )


def safe_execute(
    func: Callable[..., T],
    default: Optional[T] = None,
    log_errors: bool = True
) -> Optional[T]:
    """
    Safely execute a function, returning default value on error
    
    Args:
        func: Function to execute
        default: Default value to return on error
        log_errors: Whether to log errors
        
    Returns:
        Function result or default value
    """
    try:
        return func()
    except Exception as e:
        if log_errors:
            logger.error(f"Error in safe_execute for {func.__name__}: {e}")
        return default

