#!/usr/bin/env bash
# Linux-only process-level failure regression. Limits only the disposable
# Godot fixture process, after its actual validated original export exists.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v prlimit >/dev/null || { echo 'Requires Linux prlimit'; exit 1; }
command -v godot >/dev/null
scratch=$(mktemp -d)
child=''
trap 'if [[ -n "$child" ]]; then kill "$child" 2>/dev/null || true; fi; rm -rf -- "$scratch"' EXIT
for kind in stage backup; do
 folder="$scratch/$kind"; mkdir "$folder"
 path="$folder/portable.json"; signal="$folder/go"; log="$folder/native.log"
 XDG_DATA_HOME="$folder/profile" AON_QA_EXPORT_FAILURE="$kind" AON_QA_EXPORT_PATH="$path" AON_QA_EXPORT_SIGNAL="$signal" \
  godot --headless --audio-driver Dummy --path . --script res://tools/scenario_export_durable_native_tcp_qa.gd >"$log" 2>&1 &
 child=$!
 for _ in $(seq 1 450); do
  if grep -q '^READY ' "$log"; then break; fi
  if ! kill -0 "$child" 2>/dev/null; then break; fi
  sleep .1
 done
 if ! grep -q '^READY ' "$log"; then cat "$log"; exit 1; fi
 read -r _ old_hash new_hash old_size new_size < <(grep '^READY ' "$log")
 [[ "$old_size" -gt 1024 && "$old_hash" != "$new_hash" ]]
 if [[ "$kind" == stage ]]; then [[ "$new_size" -gt 1024 ]]; else [[ "$new_size" -lt 1024 ]]; fi
 cp -- "$path" "$folder/prior.bytes"
 [[ "$(sha256sum "$path" | cut -d' ' -f1)" == "$old_hash" ]]
 prlimit --pid "$child" --fsize=1024:1024
 touch "$signal"
 status=0; wait "$child" || status=$?; child=''
 # SIGXFSZ may terminate the child or surface a graceful IO error depending
 # on its OS signal handling. Neither may modify the original destination.
 if [[ "$status" != 153 ]]; then
  [[ "$status" == 0 ]] && grep -q '^RESULT false ' "$log" || { cat "$log"; exit 1; }
 fi
 cmp -- "$folder/prior.bytes" "$path"
 [[ "$(sha256sum "$path" | cut -d' ' -f1)" == "$old_hash" ]]
 if [[ "$status" == 153 ]]; then
  shopt -s nullglob
  temps=("$folder"/.aon-scenario-*.$kind)
  [[ "${#temps[@]}" == 1 && "$(wc -c < "${temps[0]}")" == 1024 ]]
  shopt -u nullglob
 fi
 echo "Pass $kind write failure: original $old_size bytes and SHA256 $old_hash preserved (child exit $status)"
done
