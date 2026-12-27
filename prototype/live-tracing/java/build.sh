#!/bin/sh
# Builds tracer.jar and probes.jar. With a folder as argument they go there. The launcher and the compiler of the app are only read.
set -e
cd "$(dirname "$0")"
root=../../..
out="${1:-..}"
jdk="${JDK8_HOME:-/usr/lib/jvm/java-8-openjdk-amd64}"
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
work="$(mktemp -d)"
for part in tracer probes; do
  mkdir "$work/$part"
  "$jdk/bin/javac" -XDignore.symbol.file -cp "$root/public/java/launcher.jar:$jdk/lib/tools.jar" -d "$work/$part" "$part"/cs102run/*.java
  "$jdk/bin/jar" cf "$out/$part.jar" -C "$work/$part" .
done
rm -r "$work"
