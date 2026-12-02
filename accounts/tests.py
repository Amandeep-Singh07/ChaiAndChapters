from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

User = get_user_model()


class AuthAPITests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.user_data = {
            "name": "Reader One",
            "email": "reader@example.com",
            "password": "strongpassword123",
        }

    def test_register_and_duplicate_email_rejected(self):
        res = self.client.post("/api/auth/register", self.user_data, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertTrue(res.data["success"])
        self.assertIn("token", res.data)
        self.assertEqual(res.data["user"]["email"], "reader@example.com")

        dup = self.client.post("/api/auth/register", self.user_data, format="json")
        self.assertEqual(dup.status_code, 400)
        self.assertFalse(dup.data["success"])

    def test_login_cookie_and_profile_update_and_change_password(self):
        self.client.post("/api/auth/register", self.user_data, format="json")

        # Unauthenticated profile request returns 401
        unauth = self.client.get("/api/auth/profile")
        self.assertEqual(unauth.status_code, 401)

        # Login sets httpOnly cookie and returns token
        login_res = self.client.post(
            "/api/auth/login",
            {"email": self.user_data["email"], "password": self.user_data["password"]},
            format="json",
        )
        self.assertEqual(login_res.status_code, 200)
        self.assertTrue(login_res.data["success"])
        self.assertIn("token", login_res.cookies)

        # Profile GET works via cookie
        prof_res = self.client.get("/api/auth/profile")
        self.assertEqual(prof_res.status_code, 200)
        self.assertEqual(prof_res.data["user"]["name"], "Reader One")

        # Profile PUT updates name
        upd_res = self.client.put(
            "/api/auth/profile", {"name": "Updated Reader"}, format="json"
        )
        self.assertEqual(upd_res.status_code, 200)
        self.assertEqual(upd_res.data["user"]["name"], "Updated Reader")

        # Change password rejects wrong currentPassword
        bad_pw = self.client.post(
            "/api/auth/change-password",
            {"currentPassword": "wrong", "newPassword": "newpassword456"},
            format="json",
        )
        self.assertEqual(bad_pw.status_code, 400)

        # Change password succeeds with valid currentPassword
        ok_pw = self.client.post(
            "/api/auth/change-password",
            {
                "currentPassword": self.user_data["password"],
                "newPassword": "newpassword456",
            },
            format="json",
        )
        self.assertEqual(ok_pw.status_code, 200)

        # Logout clears cookie
        logout_res = self.client.post("/api/auth/logout")
        self.assertEqual(logout_res.status_code, 200)

        # Login with new password works
        relogin = self.client.post(
            "/api/auth/login",
            {"email": self.user_data["email"], "password": "newpassword456"},
            format="json",
        )
        self.assertEqual(relogin.status_code, 200)

    @override_settings(GOOGLE_CLIENT_ID="")
    def test_google_config_disabled_when_unset(self):
        res = self.client.get("/api/auth/google/config")
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.data["enabled"])
        self.assertEqual(res.data["clientId"], "")

        post_res = self.client.post(
            "/api/auth/google", {"credential": "dummy"}, format="json"
        )
        self.assertEqual(post_res.status_code, 503)

    @override_settings(GOOGLE_CLIENT_ID="test-client-id.apps.googleusercontent.com")
    @patch("accounts.views.id_token.verify_oauth2_token")
    def test_google_oauth_signup_login_and_validation(self, mock_verify):
        cfg = self.client.get("/api/auth/google/config")
        self.assertEqual(cfg.status_code, 200)
        self.assertTrue(cfg.data["enabled"])

        # Missing credential -> 400
        missing = self.client.post("/api/auth/google", {}, format="json")
        self.assertEqual(missing.status_code, 400)

        # Invalid token -> 401
        mock_verify.side_effect = ValueError("Invalid token")
        invalid = self.client.post(
            "/api/auth/google", {"credential": "bad-token"}, format="json"
        )
        self.assertEqual(invalid.status_code, 401)

        # Unverified email -> 401
        mock_verify.side_effect = None
        mock_verify.return_value = {
            "iss": "https://accounts.google.com",
            "email": "googleuser@example.com",
            "email_verified": False,
            "name": "Google Reader",
        }
        unverified = self.client.post(
            "/api/auth/google", {"credential": "unverified-token"}, format="json"
        )
        self.assertEqual(unverified.status_code, 401)

        # Valid Google sign-up creates user, sets httpOnly cookie, unusable password
        mock_verify.return_value = {
            "iss": "https://accounts.google.com",
            "email": "GoogleUser@Example.com",
            "email_verified": True,
            "name": "Google Reader",
        }
        ok = self.client.post(
            "/api/auth/google", {"credential": "valid-token"}, format="json"
        )
        self.assertEqual(ok.status_code, 200)
        self.assertTrue(ok.data["success"])
        self.assertEqual(ok.data["user"]["email"], "googleuser@example.com")
        self.assertEqual(ok.data["user"]["name"], "Google Reader")
        self.assertFalse(ok.data["user"]["hasPassword"])
        self.assertIn("token", ok.cookies)

        # Subsequent Google sign-in reuses same user without duplication
        ok_again = self.client.post(
            "/api/auth/google", {"credential": "valid-token"}, format="json"
        )
        self.assertEqual(ok_again.status_code, 200)
        self.assertEqual(User.objects.filter(email="googleuser@example.com").count(), 1)

        # Google user without local password can set one via change-password
        set_pw = self.client.post(
            "/api/auth/change-password",
            {"newPassword": "localpassword123"},
            format="json",
        )
        self.assertEqual(set_pw.status_code, 200)
        user = User.objects.get(email="googleuser@example.com")
        self.assertTrue(user.has_usable_password())
