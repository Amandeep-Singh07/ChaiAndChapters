from django.urls import re_path

from .views import (
    GetRecommendationsView,
    HealthCheckView,
    LegacyUserReadingListView,
    PopularBooksView,
    ReadingListDetailView,
    ReadingListView,
)

urlpatterns = [
    # Optional trailing slashes match frontend fetch URLs without POST redirect issues.
    re_path(r"^get-response/?$", GetRecommendationsView.as_view(), name="get-response"),
    re_path(r"^api/popular-books/?$", PopularBooksView.as_view(), name="popular-books"),
    re_path(
        r"^api/user/reading-list/?$",
        LegacyUserReadingListView.as_view(),
        name="user-reading-list",
    ),
    re_path(
        r"^api/books/reading-list/?$",
        ReadingListView.as_view(),
        name="books-reading-list",
    ),
    re_path(
        r"^api/books/reading-list/(?P<book_id>\d+)/?$",
        ReadingListDetailView.as_view(),
        name="books-reading-list-detail",
    ),
    re_path(r"^api/health/?$", HealthCheckView.as_view(), name="health-check"),
    re_path(r"^api/test-db/?$", HealthCheckView.as_view(), name="test-db"),
]
