"""Isolate test configuration from development runtime settings."""

import os

os.environ["SYNAPSE_PERSONALIZED_TUTOR_ENABLED"] = "false"
