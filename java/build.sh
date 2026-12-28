#!/bin/sh
# Builds public/java/launcher.jar, or the file given as the first argument.
set -e
out="$(realpath -m "${1:-$(dirname "$0")/../public/java/launcher.jar}")"
cd "$(dirname "$0")"
jdk="${JDK8_HOME:-/usr/lib/jvm/java-8-openjdk-amd64}"
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
javac8="$(realpath -m ../public/java/javac8.jar)"
work="$(mktemp -d)"
mkdir "$work/launcher" "$work/javac" "$work/patch"
if [ ! -f "$javac8" ]; then
  (cd "$work/javac" && "$jdk/bin/jar" xf "$jdk/lib/tools.jar" com/sun/tools/javac com/sun/tools/doclint com/sun/source jdk)
  "$jdk/bin/jar" cf "$javac8" -C "$work/javac" .
fi
"$jdk/bin/javac" -XDignore.symbol.file -cp "$jdk/lib/tools.jar" -d "$work/launcher" launcher/cs102run/*.java
# The launcher comes before javac8.jar in the class path, so these changed classes of javac win.
"$jdk/bin/javac" -d "$work/patch" patch/PlainMaps.java
(cd "$work/launcher" && "$jdk/bin/jar" xf "$javac8" com/sun/tools/javac && find com -type f ! -exec grep -q java/util/WeakHashMap {} \; -delete && find com -type d -empty -delete && find com -type f -exec "$jdk/bin/java" -cp "$work/patch" PlainMaps {} +)
# Fixed times, a sorted list and no manifest: the same sources give the same file.
(cd "$work/launcher" && find . -type f -exec env TZ=UTC touch -t 198001020000 {} + && find cs102run com -type f | LC_ALL=C sort > "$work/list" && TZ=UTC "$jdk/bin/jar" cfM "$work/launcher.jar" "@$work/list")
cp "$work/launcher.jar" "$out"
