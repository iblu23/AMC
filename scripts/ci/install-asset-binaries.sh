#!/usr/bin/env bash
set -euo pipefail

echo "[asset-binaries] Installing toktx and build prerequisites"
sudo apt-get update
sudo apt-get install -y --no-install-recommends ktx-tools python3-pip unzip curl

echo "[asset-binaries] Installing pyftsubset (fonttools)"
python3 -m pip install --user --upgrade fonttools brotli

export PATH="$HOME/.local/bin:$PATH"

if [[ -n "${GITHUB_PATH:-}" ]]; then
  echo "$HOME/.local/bin" >> "$GITHUB_PATH"
fi

if command -v basisu >/dev/null 2>&1; then
  echo "[asset-binaries] basisu already available"
else
  echo "[asset-binaries] Attempting apt install for basisu"
  if sudo apt-get install -y --no-install-recommends basisu; then
    echo "[asset-binaries] basisu installed from apt"
  else
    echo "[asset-binaries] basisu not available in apt; downloading release archive"
    BASISU_VERSION="${BASISU_VERSION:-1.16.4}"
    BASISU_URL="${BASISU_URL:-https://github.com/BinomialLLC/basis_universal/releases/download/v${BASISU_VERSION}/basisu_linux64.zip}"
    TMP_DIR="$(mktemp -d)"
    trap 'rm -rf "$TMP_DIR"' EXIT

    curl -fL "$BASISU_URL" -o "$TMP_DIR/basisu.zip"
    unzip -q "$TMP_DIR/basisu.zip" -d "$TMP_DIR"

    BASISU_BIN="$(find "$TMP_DIR" -type f -name 'basisu' | head -n 1)"
    if [[ -z "$BASISU_BIN" ]]; then
      echo "[asset-binaries] ERROR: basisu binary not found in downloaded archive"
      exit 1
    fi

    sudo install -m 0755 "$BASISU_BIN" /usr/local/bin/basisu
    echo "[asset-binaries] basisu installed to /usr/local/bin"
  fi
fi

echo "[asset-binaries] Verifying installed tools"
command -v toktx >/dev/null 2>&1 || { echo "toktx not found"; exit 1; }
command -v basisu >/dev/null 2>&1 || { echo "basisu not found"; exit 1; }
command -v pyftsubset >/dev/null 2>&1 || { echo "pyftsubset not found"; exit 1; }

echo "[asset-binaries] Tool versions"
toktx --version | head -n 1 || true
basisu -version 2>/dev/null | head -n 1 || basisu --version 2>/dev/null | head -n 1 || true
pyftsubset --version 2>/dev/null | head -n 1 || true
