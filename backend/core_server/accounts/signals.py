from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

from core_server.accounts.models import UserProfile


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):  # noqa: ARG001
    if created:
        UserProfile.objects.create(user=instance)


@receiver(post_save, sender=User)
def ensure_user_profile(sender, instance, **kwargs):  # noqa: ARG001
    UserProfile.objects.get_or_create(user=instance)
