import logging

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.authentication import OptionalCookieOrHeaderJWTAuthentication

from .models import ReadingListBook
from .serializers import ReadingListBookSerializer
from .services import get_gemini_recommendations

logger = logging.getLogger(__name__)
User = get_user_model()

POPULAR_BOOKS = [
    {
        "title": "Project Hail Mary",
        "author": "Andy Weir",
        "genres": ["Science Fiction", "Adventure"],
        "description": "A lone astronaut must save humanity from extinction.",
    },
    {
        "title": "The Midnight Library",
        "author": "Matt Haig",
        "genres": ["Fiction", "Fantasy"],
        "description": "A library between life and death offers infinite possibilities.",
    },
]


MAX_PROMPT_LENGTH = 4000


class GetRecommendationsView(APIView):
    # Public endpoint: bypass JWT auth so stale browser cookies do not cause 401.
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "recommendations"

    def post(self, request):
        prompt = request.data.get("prompt")
        if not isinstance(prompt, str) or not prompt.strip():
            return Response(
                {"error": "Prompt is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(prompt) > MAX_PROMPT_LENGTH:
            return Response(
                {"error": f"Prompt is too long (max {MAX_PROMPT_LENGTH} characters)"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            content = get_gemini_recommendations(prompt)
            return Response({"response": content}, status=status.HTTP_200_OK)
        except Exception as exc:
            logger.exception("Error fetching response from Gemini AI: %s", exc)
            return Response(
                {"error": "Failed to fetch response from Gemini AI"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class PopularBooksView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(POPULAR_BOOKS, status=status.HTTP_200_OK)


class LegacyUserReadingListView(APIView):
    authentication_classes = [OptionalCookieOrHeaderJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request):
        if not request.user or not request.user.is_authenticated:
            return Response(
                {
                    "success": True,
                    "message": "Public reading list",
                    "readingList": [
                        {
                            "title": "Sign in to see your personalized reading list",
                            "isPublic": True,
                        }
                    ],
                },
                status=status.HTTP_200_OK,
            )

        books = ReadingListBook.objects.filter(user=request.user)
        serialized = ReadingListBookSerializer(books, many=True).data
        return Response(
            {
                "success": True,
                "message": "User reading list",
                "readingList": serialized,
                "userName": request.user.name or request.user.email,
            },
            status=status.HTTP_200_OK,
        )


class ReadingListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        books = ReadingListBook.objects.filter(user=request.user)
        return Response(
            {
                "success": True,
                "books": ReadingListBookSerializer(books, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = ReadingListBookSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"success": False, "message": "Invalid book data", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        book = serializer.save(user=request.user)
        return Response(
            {
                "success": True,
                "message": "Book added to reading list",
                "book": ReadingListBookSerializer(book).data,
            },
            status=status.HTTP_201_CREATED,
        )


class ReadingListDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_user_book(self, request, book_id):
        # Scope lookup to request.user so users cannot modify or delete others' books.
        return ReadingListBook.objects.filter(pk=book_id, user=request.user).first()

    def patch(self, request, book_id):
        book = self._get_user_book(request, book_id)
        if not book:
            return Response(
                {"success": False, "message": "Book not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = ReadingListBookSerializer(book, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(
                {"success": False, "message": "Invalid book data", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer.save()
        return Response(
            {
                "success": True,
                "message": "Book updated",
                "book": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    def put(self, request, book_id):
        return self.patch(request, book_id)

    def delete(self, request, book_id):
        book = self._get_user_book(request, book_id)
        if not book:
            return Response(
                {"success": False, "message": "Book not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        book.delete()
        return Response(
            {"success": True, "message": "Book removed from reading list"},
            status=status.HTTP_200_OK,
        )


class HealthCheckView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            count = User.objects.count()
            return Response(
                {
                    "success": True,
                    "message": "Database connection is working",
                    "usersCount": count,
                },
                status=status.HTTP_200_OK,
            )
        except Exception as exc:
            logger.exception("Database health check failed: %s", exc)
            return Response(
                {
                    "success": False,
                    "message": "Database check failed",
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
