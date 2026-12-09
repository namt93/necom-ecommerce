#!/usr/bin/env bash
set -euo pipefail

event="${EVENT_NAME:?set EVENT_NAME to the GitHub event name}"

case "$event" in
  pull_request)
    base="HEAD^1"
    ;;
  push)
    base="${BEFORE_SHA:?set BEFORE_SHA to the commit before the push}"
    git cat-file -e "$base^{commit}" 2>/dev/null || git fetch --quiet --depth=1 origin "$base"
    ;;
  *)
    base=""
    ;;
esac

relevant=true
if [ -n "$base" ] && git diff --quiet "$base" HEAD -- "$@"; then
  relevant=false
fi

echo "Relevant changes for $*: $relevant"
echo "relevant=$relevant" >> "${GITHUB_OUTPUT:?set GITHUB_OUTPUT to the step output file}"
