#!/usr/bin/env bash
# Build and test the portable launcher using the Microsoft .NET Framework 4.8 API.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [[ $# != 3 ]]; then
    echo "Usage: bash build.sh game.zip Age-of-Nukes-Update.zip output-directory" >&2
    exit 2
fi
: "${NET48_REF:?Set NET48_REF to the Microsoft .NET Framework 4.8 reference assembly directory}"
mkdir -p "$3"
refs=(-noconfig -nostdlib -optimize+ -platform:x64 "-resource:$1,game.zip")
for lib in mscorlib System System.Core System.Xml System.Runtime.Serialization System.Windows.Forms System.Drawing System.Security System.IO.Compression System.IO.Compression.FileSystem; do
    test -f "$NET48_REF/$lib.dll" || { echo "Missing $lib.dll in $NET48_REF" >&2; exit 1; }
    refs+=("-r:$NET48_REF/$lib.dll")
done
compiler_cmd=(mcs)
if [[ -n "${MCS_EXE:-}" ]]; then compiler_cmd=("${MONO:-mono}" "$MCS_EXE"); fi
game="$3/Age of Nukes Launcher.exe"
tests="$3/launcher-tests.exe"
"${compiler_cmd[@]}" "${refs[@]}" -target:winexe "-out:$game" "$here/Launcher.cs"
"${compiler_cmd[@]}" "${refs[@]}" -main:Tests "-out:$tests" "$here/Launcher.cs" "$here/Tests.cs"
"${MONO:-mono}" "$tests" "$2"
