#!/bin/sh
# Fails if global git author leaks into this repo.
# CoachRay requires repo-local: user.name=parshvajainw
ident=$(git var GIT_AUTHOR_IDENT 2>/dev/null) || exit 0
name=${ident%% *}
if [ "$name" != "parshvajainw" ]; then
  echo "Refuse to commit as '$name'."
  echo "This repo must use repo-local git author parshvajainw (not global Parshvajain25)."
  echo "  git config user.name parshvajainw"
  echo "  git config user.email parshvajainw@users.noreply.github.com"
  exit 1
fi
exit 0
