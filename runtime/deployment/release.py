"""
runtime/deployment/release.py
Release orchestration system.

System 19: Deployment Intelligence
"""

from __future__ import annotations

import hashlib
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional

from runtime.interfaces import Result


class ReleaseStatus(str, Enum):
    """Release status states."""

    PENDING = "pending"
    BUILDING = "building"
    TESTING = "testing"
    DEPLOYING = "deploying"
    VERIFYING = "verifying"
    COMPLETED = "completed"
    FAILED = "failed"
    ROLLED_BACK = "rolled_back"


@dataclass
class Release:
    """Release metadata."""

    release_id: str
    version: str
    commit_hash: str
    status: ReleaseStatus
    created_at: float
    started_at: Optional[float] = None
    completed_at: Optional[float] = None
    artifacts: List[str] = field(default_factory=list)
    changelog: List[str] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)


class ReleaseManager:
    """
    Release orchestration system.

    Manages:
    - Release creation and tracking
    - Build artifact management
    - Release versioning
    - Deployment coordination
    """

    def __init__(self) -> None:
        self._releases: Dict[str, Release] = {}

    def create_release(
        self,
        version: str,
        commit_hash: str,
        changelog: List[str],
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Result[Release, Exception]:
        """Create a new release."""
        try:
            release_id = self._generate_release_id(version, commit_hash)

            release = Release(
                release_id=release_id,
                version=version,
                commit_hash=commit_hash,
                status=ReleaseStatus.PENDING,
                created_at=time.time(),
                changelog=changelog,
                metadata=metadata or {},
            )

            self._releases[release_id] = release

            return Result.ok(release)

        except Exception as e:
            return Result.err(e)

    def start_build(self, release_id: str) -> Result[bool, Exception]:
        """Mark release as building."""
        try:
            release = self._releases.get(release_id)
            if not release:
                return Result.err(ValueError(f"Release not found: {release_id}"))

            release.status = ReleaseStatus.BUILDING
            release.started_at = time.time()

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def add_artifact(
        self,
        release_id: str,
        artifact_path: str,
    ) -> Result[bool, Exception]:
        """Add build artifact to release."""
        try:
            release = self._releases.get(release_id)
            if not release:
                return Result.err(ValueError(f"Release not found: {release_id}"))

            release.artifacts.append(artifact_path)

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def mark_testing(self, release_id: str) -> Result[bool, Exception]:
        """Mark release as in testing phase."""
        try:
            release = self._releases.get(release_id)
            if not release:
                return Result.err(ValueError(f"Release not found: {release_id}"))

            release.status = ReleaseStatus.TESTING

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def mark_deploying(self, release_id: str) -> Result[bool, Exception]:
        """Mark release as deploying."""
        try:
            release = self._releases.get(release_id)
            if not release:
                return Result.err(ValueError(f"Release not found: {release_id}"))

            release.status = ReleaseStatus.DEPLOYING

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def mark_completed(self, release_id: str) -> Result[bool, Exception]:
        """Mark release as completed."""
        try:
            release = self._releases.get(release_id)
            if not release:
                return Result.err(ValueError(f"Release not found: {release_id}"))

            release.status = ReleaseStatus.COMPLETED
            release.completed_at = time.time()

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def mark_failed(
        self,
        release_id: str,
        reason: str,
    ) -> Result[bool, Exception]:
        """Mark release as failed."""
        try:
            release = self._releases.get(release_id)
            if not release:
                return Result.err(ValueError(f"Release not found: {release_id}"))

            release.status = ReleaseStatus.FAILED
            release.metadata["failure_reason"] = reason
            release.completed_at = time.time()

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def get_release(self, release_id: str) -> Optional[Release]:
        """Get release by ID."""
        return self._releases.get(release_id)

    def list_releases(
        self,
        status: Optional[ReleaseStatus] = None,
        limit: int = 10,
    ) -> List[Release]:
        """List releases, optionally filtered by status."""
        releases = list(self._releases.values())

        if status:
            releases = [r for r in releases if r.status == status]

        # Sort by created_at desc
        releases.sort(key=lambda r: r.created_at, reverse=True)

        return releases[:limit]

    def get_latest_successful(self) -> Optional[Release]:
        """Get the most recent successful release."""
        successful = [
            r for r in self._releases.values()
            if r.status == ReleaseStatus.COMPLETED
        ]

        if not successful:
            return None

        return max(successful, key=lambda r: r.completed_at or 0)

    def _generate_release_id(self, version: str, commit_hash: str) -> str:
        """Generate unique release ID."""
        timestamp = str(int(time.time()))
        data = f"{version}:{commit_hash}:{timestamp}"
        hash_val = hashlib.md5(data.encode()).hexdigest()[:8]
        return f"rel-{version}-{hash_val}"
