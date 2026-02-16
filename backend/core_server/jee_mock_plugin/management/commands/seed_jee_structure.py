from django.core.management.base import BaseCommand

from core_server.jee_mock_plugin.models import Subject


class Command(BaseCommand):
    help = "Seed default JEE subjects (Physics, Chemistry, Mathematics)."

    def handle(self, *args, **options):
        subjects = [
            ("Physics", "PHY"),
            ("Chemistry", "CHEM"),
            ("Mathematics", "MATH"),
        ]

        created_count = 0
        for name, code in subjects:
            _, created = Subject.objects.get_or_create(code=code, defaults={"name": name})
            if created:
                created_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"JEE structure seeded successfully. Subjects created: {created_count}."
            )
        )
