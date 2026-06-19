from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse

from .models import PollutionReport


class OfficerAuthFlowTests(TestCase):
    def setUp(self):
        self.username = 'officer_mwangi'
        self.email = 'officer.mwangi@pwani-safe.gov'
        self.password = 'securepassword123'
        self.user = User.objects.create_user(
            username=self.username,
            email=self.email,
            password=self.password,
            first_name='Officer',
            last_name='Mwangi',
            is_staff=True,
        )

    def test_dashboard_redirects_anonymous_users_to_login(self):
        response = self.client.get(reverse('officer'))
        self.assertRedirects(response, reverse('secure'))

    def test_real_officer_login_redirects_to_dashboard(self):
        response = self.client.post(reverse('secure'), {
            'username': self.email,
            'password': self.password,
        })
        self.assertRedirects(response, reverse('officer'))
        self.assertTrue(response.wsgi_request.user.is_authenticated)

    def test_real_officer_login_with_username_redirects_to_dashboard(self):
        response = self.client.post(reverse('secure'), {
            'username': self.username,
            'password': self.password,
        })
        self.assertRedirects(response, reverse('officer'))
        self.assertTrue(response.wsgi_request.user.is_authenticated)

    def test_failed_login_shows_error_message(self):
        response = self.client.post(reverse('secure'), {
            'username': self.email,
            'password': 'wrongpassword',
        })
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'coast/secure.html')
        self.assertContains(response, 'Invalid officer credentials. Please try again.')

    def test_non_staff_user_cannot_login_to_officer_portal(self):
        resident = User.objects.create_user(
            username='resident_amina',
            email='resident.amina@example.com',
            password='securepassword123',
        )

        response = self.client.post(reverse('secure'), {
            'username': resident.email,
            'password': 'securepassword123',
        })

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'coast/secure.html')
        self.assertContains(response, 'Invalid officer credentials. Please try again.')
        self.assertFalse(response.wsgi_request.user.is_authenticated)

    def test_authenticated_officer_can_revisit_dashboard(self):
        self.client.login(username=self.username, password=self.password)
        response = self.client.get(reverse('officer'))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'coast/officer.html')

    def test_officer_dashboard_shows_seeded_reports(self):
        # Authenticate first
        self.client.login(username=self.username, password=self.password)
        response = self.client.get(reverse('officer'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'PW-0001742')
        self.assertContains(response, 'PW-0001740')
        self.assertContains(response, 'PW-0001736')
        self.assertContains(response, '2 Critical Response')
        self.assertContains(response, '0.0% Resolution rate')

    def test_officer_logout_redirects_to_secure_login(self):
        self.client.login(username=self.username, password=self.password)
        response = self.client.get(reverse('officer_logout'))
        self.assertRedirects(response, reverse('secure'))

        # Verify the user is logged out
        response_dash = self.client.get(reverse('officer'))
        self.assertRedirects(response_dash, reverse('secure'))

    def test_officer_can_update_report_status(self):
        self.client.login(username=self.username, password=self.password)
        # Seed a report to update
        report = PollutionReport.objects.create(
            case_number="PW-U01",
            pollution_type=PollutionReport.PollutionType.OIL_SPILL,
            location="Mombasa Beach",
            incident_date="2026-06-17",
            status=PollutionReport.Status.SUBMITTED,
        )
        response = self.client.post(reverse('update_report_status', args=[report.id]), {
            'status': PollutionReport.Status.RESOLVED,
        })
        self.assertRedirects(response, reverse('officer'))
        report.refresh_from_db()
        self.assertEqual(report.status, PollutionReport.Status.RESOLVED)

    def test_anonymous_cannot_update_report_status(self):
        report = PollutionReport.objects.create(
            case_number="PW-U02",
            pollution_type=PollutionReport.PollutionType.OIL_SPILL,
            location="Mombasa Beach",
            incident_date="2026-06-17",
            status=PollutionReport.Status.SUBMITTED,
        )
        response = self.client.post(reverse('update_report_status', args=[report.id]), {
            'status': PollutionReport.Status.RESOLVED,
        })
        self.assertRedirects(response, reverse('secure'))
        report.refresh_from_db()
        self.assertEqual(report.status, PollutionReport.Status.SUBMITTED)


class PollutionReportTests(TestCase):
    def test_submit_valid_pollution_report(self):
        small_gif = (
            b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x00\x00\x00\x21\xf9\x04'
            b'\x01\x0a\x00\x01\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02'
            b'\x02\x4c\x01\x00\x3b'
        )
        photo = SimpleUploadedFile('test.gif', small_gif, content_type='image/gif')

        response = self.client.post(reverse('report'), {
            'pollution_type': PollutionReport.PollutionType.OIL_SPILL,
            'location': 'Mombasa Beach',
            'date': '2026-06-17',
            'time': '12:00',
            'description': 'Oil spill observed near the shore.',
            'severity': PollutionReport.Severity.HIGH,
            'reporter_type': PollutionReport.ReporterType.RESIDENT,
            'photo': photo,
            'ai_category': 'oil_spill',
            'ai_confidence': '85.5',
        })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(PollutionReport.objects.count(), 1)
        report = PollutionReport.objects.first()
        self.assertEqual(report.pollution_type, PollutionReport.PollutionType.OIL_SPILL)
        self.assertEqual(report.location, 'Mombasa Beach')
        self.assertEqual(report.severity, PollutionReport.Severity.HIGH)
        self.assertEqual(report.ai_category, 'oil_spill')
        self.assertEqual(report.ai_confidence, 85.5)
        self.assertContains(response, report.case_number)

    def test_submit_report_missing_fields_validation(self):
        response = self.client.post(reverse('report'), {
            'pollution_type': '',
            'location': 'Mombasa Beach',
            'date': '2026-06-17',
            'time': '12:00',
            'description': 'Oil spill observed near the shore.',
            'severity': PollutionReport.Severity.HIGH,
            'reporter_type': PollutionReport.ReporterType.RESIDENT,
        })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(PollutionReport.objects.count(), 0)
        self.assertContains(response, 'Pollution type is required.')
        self.assertContains(response, 'Photo is required.')


class AnalyticsPageTests(TestCase):
    def test_analytics_page_loads_dynamic_metrics(self):
        # Create reports to bypass seeding
        PollutionReport.objects.create(
            case_number="PW-T01",
            pollution_type=PollutionReport.PollutionType.OIL_SPILL,
            location="Mombasa Beach North",
            incident_date="2026-06-17",
            severity=PollutionReport.Severity.CRITICAL,
            status=PollutionReport.Status.SUBMITTED,
        )
        PollutionReport.objects.create(
            case_number="PW-T02",
            pollution_type=PollutionReport.PollutionType.PLASTIC_WASTE,
            location="Diani Beach South",
            incident_date="2026-06-16",
            severity=PollutionReport.Severity.MEDIUM,
            status=PollutionReport.Status.RESOLVED,
        )

        response = self.client.get(reverse('analytics'))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'coast/analytics.html')
        self.assertContains(response, 'Mombasa Beach North')
        self.assertContains(response, 'Diani Beach South')
