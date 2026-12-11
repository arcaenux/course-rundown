#!/bin/sh
# Shared rules: arcaenux is the only author/committer. The one co-author line allowed
# is Claude's ("Co-Authored-By: Claude <model> <noreply@anthropic.com>"); any other
# co-author or "generated with" line is refused.
OWNER_NAME="arcaenux"
OWNER_EMAIL="arcaenux@gmail.com"
ALLOWED_COAUTHOR='^[[:space:]]*co-authored-by:[[:space:]]*claude[^<]*<noreply@anthropic\.com>[[:space:]]*$'
BAD_MESSAGE='^[[:space:]]*co-authored-by:|generated with|claude\.com/claude-code|claude\.ai/code'

# check_message <file>: fails if the message contains forbidden attribution.
check_message() {
  if grep -ivE "$ALLOWED_COAUTHOR" "$1" | grep -iqE "$BAD_MESSAGE"; then
    echo "✖ Commit message contains attribution that is not allowed:" >&2
    grep -ivE "$ALLOWED_COAUTHOR" "$1" | grep -iE "$BAD_MESSAGE" >&2
    echo "  Only $OWNER_NAME <$OWNER_EMAIL> (plus a Claude co-author line) may be credited. Remove those lines." >&2
    return 1
  fi
}
