from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from .models import Enquiry


class EnquiryVisibilityTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner")
        self.other = User.objects.create_user(username="other")
        self.enquiry = Enquiry.objects.create(
            name="Test Enquiry", mobile="9000000001", course="Python",
            status="Today", counsellor=self.owner,
        )
        self.url = f"/api/enquiries/{self.enquiry.id}/"

    def test_other_user_can_list_view_and_update(self):
        self.client.force_authenticate(self.other)

        listing = self.client.get("/api/enquiries/")
        self.assertEqual([e["id"] for e in listing.data["results"]], [self.enquiry.id])
        self.assertIn("owner", listing.data["counselors"])

        self.assertEqual(self.client.get(self.url).status_code, 200)
        self.assertEqual(self.client.put(self.url, {"status": "In Progress"}).status_code, 200)

        bulk = self.client.post(
            "/api/enquiries/bulk-status/",
            {"ids": [self.enquiry.id], "status": "Spam"}, format="json",
        )
        self.assertEqual(bulk.data["updated"], 1)

    def test_anonymous_user_is_blocked(self):
        self.assertEqual(self.client.get("/api/enquiries/").status_code, 401)
        self.assertEqual(self.client.get(self.url).status_code, 401)
