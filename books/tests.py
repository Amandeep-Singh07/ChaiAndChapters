from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.authentication import generate_jwt_token
from .models import ReadingListBook

User = get_user_model()


class BooksAPITests(TestCase):
    def setUp(self):
        cache.clear()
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
        # SPA entry and client-side routes serve index.html
        for path in ["/", "/discover", "/login", "/register", "/profile"]:
            res = self.client.get(path)
            self.assertEqual(res.status_code, 200, f"Failed serving {path}")

        # Legacy *.html paths redirect to clean SPA routes
        legacy_redirects = {
            "/index.html": "/",
            "/login.html": "/login",
            "/register.html": "/register",
            "/profile.html": "/profile",
        }
        for old_path, target_path in legacy_redirects.items():
            res = self.client.get(old_path)
            self.assertEqual(res.status_code, 302, f"Expected redirect for {old_path}")
            self.assertEqual(res["Location"], target_path)

        # Built assets referenced in index.html are served
        root_res = self.client.get("/")
        html = b"".join(root_res.streaming_content).decode("utf-8")
        import re

        asset_paths = re.findall(r'(?:src|href)="(/(?:static/)?assets/[^"]+)"', html)
        self.assertTrue(len(asset_paths) > 0, "No built /assets/ references found")
        for asset_path in asset_paths:
            asset_res = self.client.get(asset_path)
            self.assertEqual(asset_res.status_code, 200, f"Failed serving {asset_path}")

    def test_popular_books_and_health(self):
        pop = self.client.get("/api/popular-books")
        self.assertEqual(pop.status_code, 200)
        self.assertIsInstance(pop.data, list)

        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertTrue(health.data["success"])
        self.assertEqual(health.data["usersCount"], 2)

        # Duplicate /api/test-db alias removed
        self.assertEqual(self.client.get("/api/test-db").status_code, 404)

    @patch("books.views.User.objects.count", side_effect=RuntimeError("sensitive db secret"))
    def test_health_check_hides_exception_details(self, _mock_count):
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 500)
        self.assertFalse(health.data["success"])
        self.assertNotIn("error", health.data)
        self.assertNotIn("sensitive db secret", str(health.data))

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

        too_long = self.client.post(
            "/get-response", {"prompt": "a" * 4001}, format="json"
        )
        self.assertEqual(too_long.status_code, 400)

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
