from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.authentication import generate_jwt_token
from .models import ReadingListBook

User = get_user_model()


class BooksAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="booklover@example.com",
            password="password123",
            name="Book Lover",
        )
        self.other_user = User.objects.create_user(
            email="other@example.com",
            password="password123",
            name="Other User",
        )
        self.token = generate_jwt_token(self.user)

    def test_frontend_pages_and_assets_served(self):
        for path in [
            "/",
            "/index.html",
            "/login.html",
            "/register.html",
            "/profile.html",
            "/styles.css",
            "/script.js",
            "/auth.js",
        ]:
            res = self.client.get(path)
            self.assertEqual(res.status_code, 200, f"Failed serving {path}")

    def test_popular_books_and_health(self):
        pop = self.client.get("/api/popular-books")
        self.assertEqual(pop.status_code, 200)
        self.assertIsInstance(pop.data, list)

        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertTrue(health.data["success"])
        self.assertEqual(health.data["usersCount"], 2)

    def test_reading_list_crud_and_isolation(self):
        # Unauthenticated returns 401
        self.assertEqual(self.client.get("/api/books/reading-list").status_code, 401)

        # Authenticate via Bearer header
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

        # Create book
        create_res = self.client.post(
            "/api/books/reading-list",
            {"title": "Dune", "author": "Frank Herbert", "status": "reading", "progress": 40},
            format="json",
        )
        self.assertEqual(create_res.status_code, 201)
        book_id = create_res.data["book"]["id"]

        # List books
        list_res = self.client.get("/api/books/reading-list")
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.data["books"]), 1)
        self.assertEqual(list_res.data["books"][0]["title"], "Dune")

        # Other user's book cannot be accessed
        other_book = ReadingListBook.objects.create(
            user=self.other_user, title="Secret Book", author="Anon"
        )
        self.assertEqual(
            self.client.patch(
                f"/api/books/reading-list/{other_book.id}",
                {"status": "completed"},
                format="json",
            ).status_code,
            404,
        )

        # Update own book
        patch_res = self.client.patch(
            f"/api/books/reading-list/{book_id}",
            {"status": "completed", "progress": 100},
            format="json",
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.data["book"]["status"], "completed")

        # Delete own book
        del_res = self.client.delete(f"/api/books/reading-list/{book_id}")
        self.assertEqual(del_res.status_code, 200)
        self.assertEqual(ReadingListBook.objects.filter(user=self.user).count(), 0)

    @override_settings(GEMINI_API_KEY="test-key")
    @patch("books.views.get_gemini_recommendations")
    def test_get_response_success_and_validation(self, mock_gemini):
        mock_gemini.return_value = "Recommendation 1: Title: Dune\nAuthor: Frank Herbert"

        bad = self.client.post("/get-response", {"prompt": ""}, format="json")
        self.assertEqual(bad.status_code, 400)

        ok = self.client.post(
            "/get-response", {"prompt": "Recommend sci-fi books"}, format="json"
        )
        self.assertEqual(ok.status_code, 200)
        self.assertIn("Dune", ok.data["response"])
        mock_gemini.assert_called_once_with("Recommend sci-fi books")

    @override_settings(GEMINI_API_KEY="test-key")
    @patch("books.views.get_gemini_recommendations")
    def test_get_response_ignores_stale_token_cookie(self, mock_gemini):
        mock_gemini.return_value = "Recommendation 1: Title: Dune\nAuthor: Frank Herbert"
        self.client.cookies["token"] = "stale.invalid.jwt"
        res = self.client.post(
            "/get-response", {"prompt": "Recommend sci-fi books"}, format="json"
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn("Dune", res.data["response"])

    @override_settings(GEMINI_API_KEY="")
    def test_get_response_missing_api_key(self):
        res = self.client.post(
            "/get-response", {"prompt": "Recommend books"}, format="json"
        )
        self.assertEqual(res.status_code, 500)
        self.assertIn("error", res.data)
