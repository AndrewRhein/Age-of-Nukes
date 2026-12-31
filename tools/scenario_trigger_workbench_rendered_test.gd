extends "res://tools/scenario_trigger_workbench_native_tcp_qa.gd"
# Separate registered native Godot gate: the desktop runner recognizes the
# executable and isolates user:// before actual renderer/authority testing.
func wants_real_renderer()->bool:return true
