#!/bin/sh
set -e
cd "$(dirname "$0")"
jdk="${JDK8_HOME:-/usr/lib/jvm/java-8-openjdk-amd64}"
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
work="$(mktemp -d)"
mkdir "$work/launcher" "$work/javac"
"$jdk/bin/javac" -XDignore.symbol.file -cp "$jdk/lib/tools.jar" -d "$work/launcher" launcher/cs102run/*.java
# Fixed times, a sorted list and no manifest: the same sources give the same file.
(cd "$work/launcher" && find . -type f -exec env TZ=UTC touch -t 198001020000 {} + && find cs102run -type f | LC_ALL=C sort > "$work/list" && TZ=UTC "$jdk/bin/jar" cfM "$work/launcher.jar" "@$work/list")
cp "$work/launcher.jar" ../public/java/launcher.jar
if [ ! -f ../public/java/javac8.jar ]; then
  (cd "$work/javac" && "$jdk/bin/jar" xf "$jdk/lib/tools.jar" com/sun/tools/javac com/sun/tools/doclint com/sun/source jdk)
  "$jdk/bin/jar" cf ../public/java/javac8.jar -C "$work/javac" .
fi
