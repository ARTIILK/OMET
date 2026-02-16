from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone


class Plugin(models.Model):
    name = models.CharField(max_length=150)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    version = models.CharField(max_length=20, default="1.0.0")
    is_active = models.BooleanField(default=False)
    installed_at = models.DateTimeField(auto_now_add=True)
    activated_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_plugins",
    )

    class Meta:
        ordering = ["name", "slug"]

    def clean(self):
        errors = {}

        if self.slug and self.slug != self.slug.lower():
            errors["slug"] = "Slug must be lowercase."

        if self.is_active:
            queryset = Plugin.objects.filter(slug=self.slug, is_active=True)
            if self.pk:
                queryset = queryset.exclude(pk=self.pk)
            if queryset.exists():
                errors["is_active"] = "Only one active plugin instance per slug is allowed."

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        was_active = False
        if self.pk:
            was_active = (
                Plugin.objects.filter(pk=self.pk)
                .values_list("is_active", flat=True)
                .first()
            )

        if self.is_active and not was_active:
            self.activated_at = timezone.now()

        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.name} ({self.slug})"
