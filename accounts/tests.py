from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

User = get_user_model()


class AuthAPITests(TestCase):
    def setUp(self):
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
