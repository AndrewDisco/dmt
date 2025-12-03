#!/bin/bash

# Cross-Platform Build Script for IPTO-DMT
# This script runs on Linux to build for all platforms

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
DIST_DIR="$PROJECT_DIR/dist"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[OK]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_step() { echo -e "${CYAN}[STEP]${NC} $1"; }

# Default values
PLATFORM="all"
ARCH=""
ENV="production"
SKIP_DEPS=false
SKIP_CSS=false
CLEAN=false

show_help() {
    cat << EOF
IPTO-DMT Cross-Platform Build Script

Usage: ./scripts/build-all.sh [OPTIONS]

Options:
    -p, --platform PLATFORM    Target platform (linux, win, mac, all) [default: all]
    -a, --arch ARCH            Target architecture (x64, arm64, ia32, armv7l)
    -e, --env ENV              Build environment (production, staging, development) [default: production]
    --skip-deps                Skip dependency installation
    --skip-css                 Skip CSS build
    --clean                    Clean dist directory before build
    -h, --help                 Show this help message

Examples:
    # Build all platforms
    ./scripts/build-all.sh

    # Build Linux x64 only
    ./scripts/build-all.sh -p linux -a x64

    # Build Windows for all architectures
    ./scripts/build-all.sh -p win

    # Clean build for production
    ./scripts/build-all.sh --clean -e production

Cross-compilation notes:
    - Windows builds require Wine on Linux (sudo apt install wine64)
    - macOS builds from Linux will be unsigned
    - For signed macOS builds, use a macOS machine or CI runner

EOF
}

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -p|--platform)
            PLATFORM="$2"
            shift 2
            ;;
        -a|--arch)
            ARCH="$2"
            shift 2
            ;;
        -e|--env)
            ENV="$2"
            shift 2
            ;;
        --skip-deps)
            SKIP_DEPS=true
            shift
            ;;
        --skip-css)
            SKIP_CSS=true
            shift
            ;;
        --clean)
            CLEAN=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            log_error "Unknown option: $1"
            show_help
            exit 1
            ;;
    esac
done

echo ""
echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  IPTO-DMT Cross-Platform Build        ${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

cd "$PROJECT_DIR"

# Check environment
log_step "Checking build environment..."

if ! command -v node &> /dev/null; then
    log_error "Node.js is not installed"
    exit 1
fi
log_info "Node.js: $(node --version)"

if ! command -v npm &> /dev/null; then
    log_error "npm is not installed"
    exit 1
fi
log_info "npm: $(npm --version)"

# Check for Wine (needed for Windows builds on Linux)
if [[ "$PLATFORM" == "win" || "$PLATFORM" == "all" ]]; then
    if ! command -v wine &> /dev/null; then
        log_warning "Wine not found - Windows builds may fail"
        log_info "Install with: sudo apt install wine64"
    else
        log_info "Wine: $(wine --version 2>/dev/null || echo 'installed')"
    fi
fi

# Clean dist if requested
if [[ "$CLEAN" == true ]]; then
    log_step "Cleaning dist directory..."
    rm -rf "$DIST_DIR"
    log_success "Dist directory cleaned"
fi

# Install dependencies
if [[ "$SKIP_DEPS" == false ]]; then
    log_step "Installing dependencies..."
    npm ci || npm install
    log_success "Dependencies installed"
fi

# Prepare build config
log_step "Preparing $ENV build configuration..."
node scripts/prepare-build-config.js "$ENV"
log_success "Build configuration prepared"

# Build CSS
if [[ "$SKIP_CSS" == false ]]; then
    log_step "Building CSS..."
    npm run build:css
    log_success "CSS built"
fi

# Build function
build_platform() {
    local platform=$1
    local arch=$2

    if [[ -n "$arch" ]]; then
        log_step "Building $platform ($arch)..."
        npx electron-builder --$platform --$arch
    else
        log_step "Building $platform (all architectures)..."
        npx electron-builder --$platform
    fi
}

# Export environment variables
export GH_TOKEN="${GH_TOKEN:-}"
export ELECTRON_BUILDER_ALLOW_UNRESOLVED_DEPENDENCIES=true

# Disable code signing for cross-compiled macOS builds
if [[ "$(uname)" == "Linux" && ("$PLATFORM" == "mac" || "$PLATFORM" == "all") ]]; then
    export CSC_IDENTITY_AUTO_DISCOVERY=false
    log_warning "Building unsigned macOS packages (cross-compilation)"
fi

# Perform builds
log_step "Starting builds..."
echo ""

case "$PLATFORM" in
    linux)
        build_platform linux "$ARCH"
        ;;
    win)
        build_platform win "$ARCH"
        ;;
    mac)
        build_platform mac "$ARCH"
        ;;
    all)
        log_info "Building for all platforms..."
        echo ""

        log_info "--- Linux ---"
        build_platform linux "$ARCH" || log_warning "Linux build failed"
        echo ""

        log_info "--- Windows ---"
        build_platform win "$ARCH" || log_warning "Windows build failed"
        echo ""

        log_info "--- macOS ---"
        build_platform mac "$ARCH" || log_warning "macOS build failed"
        echo ""
        ;;
    *)
        log_error "Unknown platform: $PLATFORM"
        exit 1
        ;;
esac

# List generated artifacts
echo ""
log_step "Generated artifacts:"
echo ""

if [[ -d "$DIST_DIR" ]]; then
    # Group by platform
    echo -e "${CYAN}Linux:${NC}"
    find "$DIST_DIR" -maxdepth 1 -type f \( -name "*.deb" -o -name "*.rpm" -o -name "*.AppImage" -o -name "*linux*.tar.gz" \) 2>/dev/null | while read f; do
        size=$(du -h "$f" | cut -f1)
        echo "  $(basename "$f") ($size)"
    done

    echo -e "${CYAN}Windows:${NC}"
    find "$DIST_DIR" -maxdepth 1 -type f \( -name "*.exe" -o -name "*win*.zip" \) 2>/dev/null | while read f; do
        size=$(du -h "$f" | cut -f1)
        echo "  $(basename "$f") ($size)"
    done

    echo -e "${CYAN}macOS:${NC}"
    find "$DIST_DIR" -maxdepth 1 -type f \( -name "*.dmg" -o -name "*mac*.zip" \) 2>/dev/null | while read f; do
        size=$(du -h "$f" | cut -f1)
        echo "  $(basename "$f") ($size)"
    done
else
    log_warning "No dist directory found"
fi

echo ""
log_success "Build complete!"
echo ""
