import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        username="citizen", password="strongpass123", phone="650000000")


@pytest.fixture
def analyst(db):
    return User.objects.create_user(
        username="analyst1", password="strongpass123", role="analyst")


@pytest.fixture
def institution(db):
    return User.objects.create_user(
        username="bank1", password="strongpass123", role="institution")


# Each authenticated client is its OWN APIClient instance so tests can use
# several distinct identities at once without them clobbering each other.
@pytest.fixture
def auth_client(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def analyst_client(analyst):
    c = APIClient()
    c.force_authenticate(user=analyst)
    return c
