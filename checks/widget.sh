#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d)
javac -d "$out" android/src/main/java/pet/mallow/Route.java checks/RouteTest.java
java -Djava.awt.headless=true -cp "$out" pet.mallow.RouteTest
