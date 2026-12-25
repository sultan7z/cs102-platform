#!/bin/sh
set -e
cd "$(dirname "$0")"
jdk="${JDK8_HOME:-/usr/lib/jvm/java-8-openjdk-amd64}"
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
work="$(mktemp -d)"
mkdir "$work/launcher" "$work/javac"
"$jdk/bin/javac" -XDignore.symbol.file -cp "$jdk/lib/tools.jar" -d "$work/launcher" launcher/cs102run/*.java
"$jdk/bin/jar" cf ../public/java/launcher.jar -C "$work/launcher" .
if [ ! -f ../public/java/javac8.jar ]; then
  (cd "$work/javac" && "$jdk/bin/jar" xf "$jdk/lib/tools.jar" com/sun/tools/javac com/sun/tools/doclint com/sun/source jdk)
  "$jdk/bin/jar" cf ../public/java/javac8.jar -C "$work/javac" .
fi
