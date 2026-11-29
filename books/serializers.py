from rest_framework import serializers

from .models import ReadingListBook


class ReadingListBookSerializer(serializers.ModelSerializer):
    addedAt = serializers.DateTimeField(source="added_at", read_only=True)

    class Meta:
        model = ReadingListBook
        fields = ["id", "title", "author", "status", "progress", "addedAt"]

    def validate_title(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Book title is required")
        return cleaned

    def validate_progress(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Progress must be between 0 and 100")
        return value
