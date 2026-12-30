#!/usr/bin/env bash
set -euo pipefail

base="${1:?usage: check-missing-tests.sh <base-ref>}"
cd "$(git rev-parse --show-toplevel)"

is_in_scope() {
  case "$1" in
    web/src/*.ts | web/src/*.tsx | services/product/src/*.ts | services/user/src/*.ts | services/order/src/*.ts) return 0 ;;
  esac
  return 1
}

is_exempt() {
  case "$1" in
    *.test.ts | *.test.tsx | *.d.ts | */index.ts | */src/test/*) return 0 ;;
    web/src/types/* | web/src/constants/* | web/src/theme/*) return 0 ;;
    web/src/config/routeNames.ts | web/src/routes-config/types.ts) return 0 ;;
    web/src/main.tsx | web/src/App.tsx | web/src/routes/Root.tsx) return 0 ;;
    services/product/src/app.ts | services/product/src/db.ts) return 0 ;;
    services/product/src/models/*) return 0 ;;
    services/user/src/app.ts | services/user/src/db.ts | services/user/src/models/*) return 0 ;;
    services/order/src/app.ts | services/order/src/db.ts | services/order/src/models/*) return 0 ;;
  esac
  return 1
}

has_test() {
  local file="$1"
  local dir name candidate rest
  dir="$(dirname "$file")"
  name="$(basename "$file")"
  name="${name%.*}"

  for candidate in "$dir/$name".*; do
    rest="${candidate#"$dir/$name".}"
    case "$rest" in
      test.ts | test.tsx | unit.test.ts | e2e.test.ts) return 0 ;;
      *.*.e2e.test.ts) ;;
      *.e2e.test.ts) return 0 ;;
    esac
  done

  case "$file" in
    services/product/src/*/routes/*.routes.ts | services/user/src/*/routes/*.routes.ts | services/order/src/*/routes/*.routes.ts)
      for candidate in "$dir"/*.e2e.test.ts; do
        [ -e "$candidate" ] && return 0
      done
      ;;
  esac
  return 1
}

missing=0
while IFS= read -r file; do
  [ -f "$file" ] || continue
  is_in_scope "$file" || continue
  is_exempt "$file" && continue
  has_test "$file" && continue

  missing=$((missing + 1))
  name="$(basename "${file%.*}")"
  message="No test found. Add $name.test.ts(x), $name.unit.test.ts or $name.<word>.e2e.test.ts in the same folder, or add the file to the exempt list in .github/scripts/check-missing-tests.sh."
  if [ -n "${GITHUB_ACTIONS:-}" ]; then
    echo "::error file=$file::$message"
  else
    echo "$file: $message"
  fi
done < <(git diff --name-only --diff-filter=AMR "$base...HEAD")

if [ "$missing" -gt 0 ]; then
  echo "$missing changed source file(s) have no test."
  exit 1
fi
echo "Every changed source file has a test or is exempt."
