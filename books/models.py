from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class ReadingListBook(models.Model):
    """A book saved to a user's personal reading list."""

    STATUS_WISHLIST = "wishlist"
    STATUS_READING = "reading"
    STATUS_COMPLETED = "completed"
    STATUS_CHOICES = [
        (STATUS_WISHLIST, "Want to Read"),
        (STATUS_READING, "Currently Reading"),
        (STATUS_COMPLETED, "Completed"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reading_list",
    )
    title = models.CharField(max_length=255)
    author = models.CharField(max_length=255, blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_WISHLIST,
    )
    progress = models.PositiveSmallIntegerField(
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    added_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-added_at"]

    def __str__(self):
        return f"{self.title} ({self.user.email})"
