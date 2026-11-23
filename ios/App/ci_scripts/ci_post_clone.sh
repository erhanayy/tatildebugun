#!/bin/sh
# ==============================================================================
# AllTripX — Apple Xcode Cloud Post-Clone Build Script
# ==============================================================================
# Xcode Cloud executes this script immediately after cloning the repository
# and before running xcodebuild archive (using Xcode 26 + iOS 26 SDK).
# It installs Node.js / CocoaPods if missing, restores npm packages, and runs
# `npx cap sync ios` to generate Capacitor config, public shell, and Pods.
# ==============================================================================

set -euo pipefail

export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8
export HOMEBREW_NO_AUTO_UPDATE=1

echo "==> [AllTripX Xcode Cloud] Starting post-clone setup..."

# Ensure Homebrew paths are available on Apple Silicon / Intel Xcode Cloud runners
if [ -d "/opt/homebrew/bin" ]; then
  export PATH="/opt/homebrew/bin:$PATH"
fi
if [ -d "/usr/local/bin" ]; then
  export PATH="/usr/local/bin:$PATH"
fi

# Install Node.js (LTS) if not already installed
if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node.js via Homebrew..."
  brew install node
fi

# Install CocoaPods if not already installed
if ! command -v pod >/dev/null 2>&1; then
  echo "==> Installing CocoaPods via Homebrew..."
  brew install cocoapods
fi

echo "==> Node version: $(node -v)"
echo "==> npm version:  $(npm -v)"
echo "==> Pod version:  $(pod --version)"

REPO_ROOT="${CI_PRIMARY_REPOSITORY_PATH:-$(cd "$(dirname "$0")/../../.." && pwd)}"
cd "$REPO_ROOT"

echo "==> Installing npm dependencies in $REPO_ROOT..."
npm ci --no-audit --no-fund

echo "==> Running Capacitor iOS sync & CocoaPods install..."
npx cap sync ios

echo "==> [AllTripX Xcode Cloud] Post-clone setup completed successfully!"

