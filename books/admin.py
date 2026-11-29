from django.contrib import admin

from .models import ReadingListBook


@admin.register(ReadingListBook)
class ReadingListBookAdmin(admin.ModelAdmin):
    list_display = ["title", "author", "user", "status", "progress", "added_at"]
    list_filter = ["status"]
    search_fields = ["title", "author", "user__email"]
