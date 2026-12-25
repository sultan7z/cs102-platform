#!/bin/sh
set -e
cd "$(dirname "$0")"
jdk="${JDK8_HOME:-/usr/lib/jvm/java-8-openjdk-amd64}"
work="$(mktemp -d)"
"$jdk/bin/javac" -XDignore.symbol.file -cp "$jdk/lib/tools.jar" -d "$work" launcher/*.java
"$jdk/bin/jar" cf cheerpj/launcher.jar -C "$work" .
compiler="$(mktemp -d)"
(cd "$compiler" && "$jdk/bin/jar" xf "$jdk/lib/tools.jar" com/sun/tools/javac com/sun/tools/doclint com/sun/source jdk)
"$jdk/bin/jar" cf cheerpj/javac8.jar -C "$compiler" .
