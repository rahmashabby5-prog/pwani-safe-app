from django.db import models


class PollutionReport(models.Model):
    class PollutionType(models.TextChoices):
        OIL_SPILL = 'oil_spill', 'Oil Spill'
        PLASTIC_WASTE = 'plastic_waste', 'Plastic Waste'
        MIXED_LITTER = 'mixed_litter', 'Mixed Litter'
        FISHING_WASTE = 'fishing_waste', 'Fishing Waste'
        OIL_CONTAMINATION = 'oil_contamination', 'Oil-like Contamination'
        CHEMICAL_WASTE = 'chemical_waste', 'Chemical Waste'
        SEWAGE = 'sewage', 'Sewage'
        SEWAGE_DISCHARGE = 'sewage_discharge', 'Sewage Discharge'
        AIR_POLLUTION = 'air_pollution', 'Air Pollution'
        WATER_POLLUTION = 'water_pollution', 'Water Pollution'
        NOISE_POLLUTION = 'noise_pollution', 'Noise Pollution'
        OTHER = 'other', 'Other'

    class Severity(models.TextChoices):
        LOW = 'low', 'Low'
        MEDIUM = 'medium', 'Medium'
        HIGH = 'high', 'High'
        CRITICAL = 'critical', 'Critical'

    class ReporterType(models.TextChoices):
        CITIZEN = 'citizen', 'Citizen'
        RESIDENT = 'resident', 'Resident'
        FISHER = 'fisher', 'Fisher'
        TOURIST = 'tourist', 'Tourist'
        STUDENT = 'student', 'Student'
        OFFICER = 'officer', 'Officer'
        COMMUNITY_GROUP = 'community_group', 'Community Group'
        NGO = 'ngo', 'NGO'
        GOVERNMENT = 'government', 'Government'
        BUSINESS = 'business', 'Business'
        ANONYMOUS = 'anonymous', 'Anonymous'

    class Status(models.TextChoices):
        SUBMITTED = 'submitted', 'Submitted'
        UNDER_REVIEW = 'under_review', 'Under Review'
        VERIFIED = 'verified', 'Verified'
        RESOLVED = 'resolved', 'Resolved'
        REJECTED = 'rejected', 'Rejected'

    case_number = models.CharField(max_length=50, unique=True)
    pollution_type = models.CharField(max_length=30, choices=PollutionType.choices)
    photo = models.ImageField(upload_to='pollution_reports/', blank=True, null=True)
    location = models.CharField(max_length=255)
    incident_date = models.DateField()
    incident_time = models.TimeField(blank=True, null=True)
    description = models.TextField()
    severity = models.CharField(
        max_length=20,
        choices=Severity.choices,
        default=Severity.MEDIUM,
    )
    reporter_type = models.CharField(
        max_length=30,
        choices=ReporterType.choices,
        default=ReporterType.CITIZEN,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.SUBMITTED,
    )
    ai_category = models.CharField(max_length=100, blank=True)
    ai_confidence = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        blank=True,
        null=True,
        help_text='AI confidence score as a percentage.',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.case_number} - {self.get_pollution_type_display()}'
