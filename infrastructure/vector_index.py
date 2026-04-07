from __future__ import annotations

import fnmatch
import hashlib
import json
import logging
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple


VECTORSTORE_PERSIST_SUBDIR = "vectorstore-local"
VECTORSTORE_COLLECTION_NAME = "amc-codebase-local"
VECTORSTORE_MANIFEST_NAME = "vectorstore-manifest.json"
MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024
INDEXABLE_SUFFIXES = {
    ".css",
    ".html",
    ".js",
    ".json",
    ".jsx",
    ".md",
    ".py",
    ".sql",
    ".toml",
    ".ts",
    ".tsx",
    ".yaml",
    ".yml",
}
EXCLUDED_DIR_NAMES = {
    ".amc_backups",
    ".cache",
    ".git",
    ".hf-cli-venv",
    ".hg",
    ".idea",
    ".kilocode",
    ".next",
    ".pnpm-store",
    ".pytest_cache",
    ".ruff_cache",
    ".turbo",
    ".venv",
    ".venv-standalone-legacy",
    ".venv-standalone-modern",
    ".vercel",
    ".yarn",
    "__pycache__",
    "build",
    "coverage",
    "dist",
    "node_modules",
    "out",
    "tmp",
    "tmp_cache",
    "vendor",
    VECTORSTORE_PERSIST_SUBDIR,
    "playwright-report",
    "test-results",
    "venv",
}
EXCLUDED_FILE_NAMES = {
    "task_history.json",
    "chroma.sqlite3",
    VECTORSTORE_MANIFEST_NAME,
}


def stable_text_embedding(text: str, dimensions: int = 256) -> List[float]:
    import math
    import re

    features = re.findall(r"[a-z0-9]+", text.lower())
    if len(features) > 1:
        features.extend(
            f"{features[i]}::{features[i + 1]}" for i in range(len(features) - 1)
        )

    vector = [0.0] * dimensions
    if not features:
        return vector

    for feature in features:
        digest = hashlib.sha256(feature.encode("utf-8")).digest()
        weight = 1.0 + min(len(feature), 24) / 24.0
        for offset in range(0, 8, 2):
            idx = int.from_bytes(digest[offset:offset + 2], "big") % dimensions
            sign = 1.0 if digest[offset + 8] % 2 == 0 else -1.0
            vector[idx] += sign * weight

    magnitude = math.sqrt(sum(value * value for value in vector))
    if magnitude == 0:
        return vector
    return [round(value / magnitude, 6) for value in vector]


class DeterministicEmbeddings:
    def __init__(self, dimensions: int = 256) -> None:
        self._dimensions = dimensions

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return [stable_text_embedding(text, self._dimensions) for text in texts]

    def embed_query(self, text: str) -> List[float]:
        return stable_text_embedding(text, self._dimensions)


@dataclass
class IndexedFileState:
    relative_path: str
    size: int
    mtime_ns: int
    sha256: str
    chunk_ids: List[str]

    def to_dict(self) -> Dict[str, Any]:
        return {
            "size": self.size,
            "mtime_ns": self.mtime_ns,
            "sha256": self.sha256,
            "chunk_ids": list(self.chunk_ids),
        }


def _load_copilotignore_patterns(base_path: Path) -> List[str]:
    ignore_file = base_path / ".copilotignore"
    if not ignore_file.is_file():
        return []
    try:
        lines = ignore_file.read_text(encoding="utf-8", errors="ignore").splitlines()
    except OSError:
        return []

    patterns: List[str] = []
    for raw_line in lines:
        line = raw_line.strip()
        if not line or line.startswith("#") or line.startswith("!"):
            continue
        patterns.append(line.lstrip("/"))
    return patterns


def _matches_ignore_pattern(relative_path: str, pattern: str) -> bool:
    normalized_path = relative_path.strip("/")
    normalized_pattern = pattern.strip().lstrip("/")
    if not normalized_pattern:
        return False
    if normalized_pattern.endswith("/"):
        prefix = normalized_pattern.rstrip("/")
        return normalized_path == prefix or normalized_path.startswith(f"{prefix}/")
    if "/" in normalized_pattern:
        return fnmatch.fnmatch(normalized_path, normalized_pattern)
    return any(fnmatch.fnmatch(part, normalized_pattern) for part in normalized_path.split("/"))


def _should_skip_path(relative_path: str, ignore_patterns: List[str]) -> bool:
    parts = [part for part in relative_path.split("/") if part and part != "."]
    if parts and parts[-1] in EXCLUDED_FILE_NAMES:
        return True
    if any(
        part in EXCLUDED_DIR_NAMES
        or part == "site-packages"
        or "venv" in part.lower()
        or part.endswith(".egg-info")
        for part in parts
    ):
        return True
    return any(_matches_ignore_pattern(relative_path, pattern) for pattern in ignore_patterns)


def iter_indexable_files(base_path: Path) -> Tuple[List[Path], Dict[str, int]]:
    ignore_patterns = _load_copilotignore_patterns(base_path)
    stats = {
        "indexed": 0,
        "skipped_dirs": 0,
        "skipped_files": 0,
        "empty_files": 0,
    }
    files_to_index: List[Path] = []

    for root, dirs, files in os.walk(base_path, topdown=True):
        root_path = Path(root)
        kept_dirs: List[str] = []
        for dir_name in dirs:
            dir_path = root_path / dir_name
            relative_dir = dir_path.relative_to(base_path).as_posix()
            if _should_skip_path(relative_dir, ignore_patterns):
                stats["skipped_dirs"] += 1
                continue
            kept_dirs.append(dir_name)
        dirs[:] = kept_dirs

        for file_name in files:
            file_path = root_path / file_name
            relative_path = file_path.relative_to(base_path).as_posix()
            if _should_skip_path(relative_path, ignore_patterns):
                stats["skipped_files"] += 1
                continue
            if file_path.suffix.lower() not in INDEXABLE_SUFFIXES:
                stats["skipped_files"] += 1
                continue
            try:
                if file_path.stat().st_size > MAX_FILE_SIZE_BYTES:
                    stats["skipped_files"] += 1
                    continue
            except OSError:
                stats["skipped_files"] += 1
                continue
            files_to_index.append(file_path)

    stats["indexed"] = len(files_to_index)
    return files_to_index, stats


def _file_fingerprint(file_path: Path) -> Tuple[int, int, str]:
    stat = file_path.stat()
    digest = hashlib.sha256(file_path.read_bytes()).hexdigest()
    return stat.st_size, stat.st_mtime_ns, digest


def _chunk_ids_for_path(relative_source: str, chunks_count: int) -> List[str]:
    safe_source = relative_source.replace("/", "::")
    return [f"{safe_source}::{index}" for index in range(chunks_count)]


def _load_manifest(path: Path) -> Dict[str, Any]:
    if not path.exists():
        return {"files": {}}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {"files": {}}


def _save_manifest(path: Path, data: Dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, sort_keys=True), encoding="utf-8")
    tmp.replace(path)


def _make_vectorstore(chroma_cls: Any, embeddings: Any, vectorstore_dir: Path) -> Any:
    return chroma_cls(
        collection_name=VECTORSTORE_COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=str(vectorstore_dir),
    )


def build_vector_store(
    *,
    base_path: Path,
    persist_dir: Path,
    chroma_cls: Any,
    text_splitter_cls: Any,
    logger: Optional[logging.Logger] = None,
) -> Any:
    runtime_logger = logger or logging.getLogger("amc.vector_index")
    files_to_index, stats = iter_indexable_files(base_path)
    if not files_to_index:
        raise RuntimeError(f"No indexable source files found under {base_path}")

    manifest_path = persist_dir / VECTORSTORE_MANIFEST_NAME
    vectorstore_dir = persist_dir / VECTORSTORE_PERSIST_SUBDIR
    vectorstore_dir.mkdir(parents=True, exist_ok=True)
    manifest = _load_manifest(manifest_path)
    previous_files: Dict[str, Dict[str, Any]] = manifest.get("files", {})

    embeddings = DeterministicEmbeddings()
    vectorstore = _make_vectorstore(chroma_cls, embeddings, vectorstore_dir)
    text_splitter = text_splitter_cls(chunk_size=2000, chunk_overlap=100)

    current_files: Dict[str, IndexedFileState] = {}
    changed_paths: List[str] = []

    for file_path in files_to_index:
        relative_source = file_path.relative_to(base_path).as_posix()
        size, mtime_ns, sha256 = _file_fingerprint(file_path)
        previous = previous_files.get(relative_source)
        if previous and previous.get("size") == size and previous.get("mtime_ns") == mtime_ns and previous.get("sha256") == sha256:
            current_files[relative_source] = IndexedFileState(
                relative_path=relative_source,
                size=size,
                mtime_ns=mtime_ns,
                sha256=sha256,
                chunk_ids=list(previous.get("chunk_ids", [])),
            )
            continue

        content = file_path.read_text(encoding="utf-8", errors="ignore")
        if not content.strip():
            stats["empty_files"] += 1
            continue

        documents = text_splitter.create_documents([content], metadatas=[{"source": relative_source}])
        chunk_ids = _chunk_ids_for_path(relative_source, len(documents))
        old_chunk_ids = list(previous.get("chunk_ids", [])) if previous else []
        if old_chunk_ids:
            vectorstore.delete(ids=old_chunk_ids)
        vectorstore.add_texts(
            [document.page_content for document in documents],
            metadatas=[document.metadata for document in documents],
            ids=chunk_ids,
        )
        current_files[relative_source] = IndexedFileState(
            relative_path=relative_source,
            size=size,
            mtime_ns=mtime_ns,
            sha256=sha256,
            chunk_ids=chunk_ids,
        )
        changed_paths.append(relative_source)

    removed_paths = sorted(set(previous_files) - set(current_files))
    for removed_path in removed_paths:
        old_chunk_ids = list(previous_files.get(removed_path, {}).get("chunk_ids", []))
        if old_chunk_ids:
            vectorstore.delete(ids=old_chunk_ids)

    persist = getattr(vectorstore, "persist", None)
    if callable(persist):
        persist()

    manifest_payload = {
        "schema_version": "1.0",
        "collection_name": VECTORSTORE_COLLECTION_NAME,
        "files": {path: state.to_dict() for path, state in sorted(current_files.items())},
    }
    _save_manifest(manifest_path, manifest_payload)

    runtime_logger.info(
        "Vector store update for %s indexed=%s changed=%s removed=%s skipped_dirs=%s skipped_files=%s empty_files=%s",
        base_path,
        len(current_files),
        len(changed_paths),
        len(removed_paths),
        stats["skipped_dirs"],
        stats["skipped_files"],
        stats["empty_files"],
    )
    return vectorstore


def query_vector_store(vectorstore: Any, query: str, *, limit: int = 4) -> str:
    documents = vectorstore.similarity_search(query, k=limit)
    if not documents:
        return "No relevant codebase context found."
    snippets: List[str] = []
    for index, document in enumerate(documents, start=1):
        metadata = getattr(document, "metadata", {}) or {}
        source = metadata.get("source", f"chunk-{index}")
        content = getattr(document, "page_content", "").strip()
        snippets.append(f"[{index}] {source}\n{content[:1200]}")
    return "\n\n".join(snippets)