#!/bin/sh
# Shared rules: arcaenux is the only author/committer, and commit messages carry
# no co-author or "generated with" attribution lines.
OWNER_NAME="arcaenux"
OWNER_EMAIL="arcaenux@gmail.com"
BAD_MESSAGE='^[[:space:]]*co-authored-by:|generated with|noreply@anthropic\.com|claude\.com/claude-code|claude\.ai/code'

# check_message <file>: fails if the message contains forbidden attribution.
check_message() {
  if grep -iqE "$BAD_MESSAGE" "$1"; then
    echo "✖ Commit message contains attribution that is not allowed:" >&2
    grep -inE "$BAD_MESSAGE" "$1" >&2
    echo "  Only $OWNER_NAME <$OWNER_EMAIL> may be credited. Remove those lines." >&2
    return 1
  fi
}
