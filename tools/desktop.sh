#!/usr/bin/env bash
# Keep the fixed Windows Godot and Node binaries in the installed launcher.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=${RUNNER_TEMP:-$(mktemp -d)}
out=$(mktemp -d "$dest/pc-update.XXXXXXXX")
mkdir -p "$out/engine"
# The game fetches the custom civs itself (civs.gd), so they take no room here.
export CIVS=none
npm ci --prefix vehicle-models/tools --ignore-scripts --no-audit --no-fund
cp data/models.json "$out/models-before-bake.json"
node tools/bake.mjs
node tools/model_index_test.mjs "$out/models-before-bake.json"
# The packed game has to fit the launcher. Only here: it rewrites tracked pictures.
if [ -n "${GITHUB_ACTIONS:-}" ]; then node tools/lighter.mjs art/buildings; fi
# Everything below runs side by side; tools/checks.mjs explains the lines. It also
# imports the art and packs the game into game.pck, which the last check starts.
node tools/checks.mjs "$out" <<'CHECKS'
# The longest ones first, so none is left running alone at the end.
node tools/commander_test.mjs
240 node tools/hero_choice_identity_test.mjs | ^Pass: | no errors
90 node tools/civic_recruitment_test.mjs | ^Pass: | no errors
180 node tools/civic_recruitment_bridge_test.mjs | ^Pass: | no errors
node tools/islands_test.mjs
node tools/save_test.mjs
node tools/civilians_test.mjs
180 node tools/finite_farms_test.mjs | ^Pass:
120 node tools/finite_farms_legacy_test.mjs | ^Pass:
120 node tools/finite_farms_ai_test.mjs | ^Pass: | no errors
node tools/idle_assignment_test.mjs
node tools/ai_civilian_assignment_test.mjs
90 node tools/shared_rules_test.mjs | ^Pass: | no errors
120 node tools/match_options_test.mjs | ^Pass: | no errors
120 node tools/match_options_bridge_test.mjs | ^Pass: | no errors
300 node tools/match_options_peer_test.mjs | ^Pass: | no errors
90 node tools/shared_opening_hero_test.mjs | ^Pass: | no errors
240 node tools/shared_opening_hero_peer_test.mjs | ^Pass: | no errors
240 node tools/shared_ready_peer_test.mjs | ^Pass: | no errors
240 node tools/shared_rules_peer_test.mjs | ^Pass: | no errors
node tools/civilian_field_haul_test.mjs
120 node tools/civilian_field_endpoint_regression.mjs | ^Pass: | no errors
180 node tools/civilian_multidepot_route_test.mjs | ^Pass: | no errors
180 node tools/civilian_road_graph_test.mjs | ^Pass: | no errors
120 node tools/civilian_field_index_test.mjs | ^Pass: | no errors
node tools/worker_queued_drop_rescue_test.mjs
180 node tools/worker_queued_drop_rescue_tcp_test.mjs | ^Pass: | no errors
node tools/ai_civilian_nearest_transfer_test.mjs
90 node tools/ai_civilian_idle_assignment_test.mjs | ^Pass: | no errors
90 node tools/ai_civilian_expansion_defer_test.mjs | ^Pass: | no errors
180 node tools/conquest_settlement_reach_test.mjs | ^Pass: | no errors
360 node tools/conquest_objective_cleanup_test.mjs | ^Pass: | no errors
360 node tools/conquest_secondary_objective_cleanup_test.mjs | ^Pass: | no errors
360 node tools/conquest_transport_objective_cleanup_test.mjs | ^Pass: | no errors
node tools/economy_plan_test.mjs
node tools/drop_candidates_test.mjs
node tools/depleted_patch_test.mjs
node tools/watch_test.mjs
90 node tools/watch_board_pause_test.mjs | ^Pass: | real time
node tools/clone_test.mjs
node tools/bake_cache_test.mjs
120 python3 tools/package_headroom_test.py
node tools/import_sources_test.mjs
node tools/checks_import_retry_test.mjs
node tools/mechanics.mjs
node tools/orders_test.mjs
node tools/conquest_test.mjs
90 node tools/conquest_refinery_reserve_test.mjs | ^Pass: | no errors
node tools/initiatives_test.mjs
node tools/civic_simplification_test.mjs
node tools/battle_powers_test.mjs
node tools/operations_test.mjs
node tools/leader_profiles_test.mjs
60 godot --headless --audio-driver Dummy --script tools/greet_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/crowd_greet_noop_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/tree_fall_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/vehicle_life_test.gd | ^Pass: | no errors
# The pack smoke test below, before packing: the menu, the library and back.
60 godot --headless --audio-driver Dummy -- --test=controls | Model cycle complete | no errors
node tools/hero_strike_test.mjs
node tools/power_progression_test.mjs
node tools/power_progression_bridge_test.mjs | real time
node tools/god_power_test.mjs
node tools/god_power_bridge_test.mjs | real time
node tools/ability_range_test.mjs
node tools/ability_range_bridge_test.mjs | real time
node tools/ability_range_peer_test.mjs | real time
node tools/unit_effect_feedback_test.mjs
node tools/squad_replenishment_test.mjs
90 node tools/squad_replenishment_bridge_test.mjs | real time
90 node tools/unit_effect_bridge_test.mjs | real time
node tools/powerbook_test.mjs
node tools/powerbook_expanded_test.mjs
node tools/recruitment_test.mjs
node tools/refund_audit_test.mjs
node tools/plan_refund_test.mjs
node tools/field_repair_retirement_test.mjs
node tools/build_priority_test.mjs
300 node --max-old-space-size=1024 tools/civilian_queued_field_harvest_test.mjs | ^Pass: | no errors
300 node tools/civilian_queued_field_isolated_test.mjs | ^Pass: | no errors
300 node --max-old-space-size=1024 tools/civilian_auto_harvest_healthy_test.mjs | ^Pass: | no errors
node tools/districts_test.mjs
node tools/objectives_test.mjs
node tools/prosperity_test.mjs
node tools/secondary_deadline_test.mjs
node tools/scenario_triggers_test.mjs
node tools/secondary_deadline_bridge_test.mjs | real time
node tools/navigation_test.mjs
node tools/formation_test.mjs
node tools/mud_test.mjs
node tools/formation_envelope_test.mjs
node tools/friendly_formation_yield_test.mjs
node tools/idle_assembly_test.mjs
node tools/crowd_test.mjs
node tools/oil_test.mjs
120 node tools/civilian_oil_refresh_test.mjs | ^Pass: | no errors
node tools/tree_test.mjs
node tools/trade_test.mjs
node tools/trade_occupied_road_test.mjs
180 node tools/trade_occupied_road_tcp_test.mjs | ^Pass: | no errors
node tools/freight_same_route_test.mjs
240 node tools/freight_same_route_tcp_test.mjs | ^Pass: | no errors
node tools/freight_report_test.mjs
node tools/roads_test.mjs
node tools/market_test.mjs
node tools/market_restock_test.mjs
node tools/units_test.mjs
node tools/anti_infantry_defense_test.mjs
node tools/doctrine_test.mjs
90 node tools/civ_economy_audit.mjs
180 node tools/civ_economy_peer_test.mjs | ^Pass: | no errors
node tools/civs_test.mjs
node tools/projects_test.mjs
node tools/building_test.mjs
node tools/ballistics_test.mjs
120 node tools/vehicle_squad_balance_test.mjs | ^Pass: | no errors
180 node tools/vehicle_balance_peer_gate.mjs | ^Pass: | no errors
300 node tools/formation_envelope_peer_gate.mjs | ^Pass: | no errors
node tools/airfields_test.mjs
node tools/carrier_production_test.mjs
node tools/naval_test.mjs
node tools/transport_test.mjs
node tools/strategy_test.mjs
node tools/lobby_test.mjs
node tools/room_header_test.mjs | real time
node tools/map_seed_test.mjs
node tools/scenario_data_test.mjs
node tools/scenario_canonical_performance_test.mjs
90 node tools/scenario_select_move_authority_test.mjs | ^Pass: | no errors
90 node tools/scenario_editor_world_data_test.mjs | ^Pass:
90 node tools/authored_setup_codec_test.mjs | ^Pass: | no errors
node tools/scenario_local_bridge_test.mjs
node tools/scenario_multiplayer_qa.mjs | real time
node tools/scenario_v2_test.mjs
node tools/caribbean_map_test.mjs
node tools/west_asia_map_test.mjs
node tools/gaul_map_test.mjs
180 node tools/gaul_wide_bridge_test.mjs | ^Pass actual paid widened bridge: Rhine | no errors
90 node tools/civilian_task_rally_gate_test.mjs | ^Pass: uncapped ordinary Worker tasks and paid construction beyond 20, save/Stop, actual paid farm rally recruits spread, and horizontal/vertical gates on unbuilt walls$ | no errors
120 node tools/civilian_task_queue_tcp_test.mjs | ^Pass: actual local desktop TCP receives 120 Worker move markers and exact ordered 119 queued destinations, then Stop clears them$ | real time | no errors
180 node tools/civilian_dense_construction_clearance_test.mjs | ^Pass: ordinary house/apartment/office/field construction and real queued manual task through active clearance/save/reload$ | no errors
180 node tools/civilian_farm_speed_test.mjs | ^Pass: finite paid crop exact 300 Food incl final 2.5 load, exact second planting payment, unchanged crop stock and save continuation$ | no errors
90 node tools/building_health_balance_test.mjs | ^Pass: 41 new building game stats, all national/era atlas values, ordinary paid civilian construction and save roundtrip; optional exact prior comparison and historical save retention$ | no errors
120 node tools/civilian_historical_save_test.mjs | ^Pass: three exact predecessor civilian paid saves retained historical HP and receipts through actual completion$ | no errors
120 node tools/scout_historical_catalog_test.mjs | ^Pass: retired catalogue preserves three exact predecessor saves and historical authored edits while denying new offers$ | no errors
90 node tools/generic_movement_metadata_test.mjs | ^Pass: eleven generic foot speeds plus all 558 nation movement metadata rows and unchanged other speed controls$ | no errors
node tools/scenario_v2_local_bridge_test.mjs
node tools/scenario_v2_peer_gate.mjs | real time
node tools/scenario_objective_scope_test.mjs
node tools/scenario_v3_test.mjs
node tools/scenario_v3_local_bridge_test.mjs
node tools/scenario_v3_peer_gate.mjs | real time
node tools/scenario_v4_test.mjs
node tools/scenario_v4_local_bridge_test.mjs
node tools/scenario_v4_peer_gate.mjs | real time
node tools/scenario_transactions_test.mjs
node tools/scenario_bulk_resources_test.mjs
node tools/scenario_bulk_civilian_test.mjs
node tools/scenario_append_seats_test.mjs
node tools/scenario_transactions_bridge_test.mjs
node tools/scenario_templates_test.mjs
node tools/scenario_templates_bridge_test.mjs
node tools/scenario_lint_test.mjs
node tools/scenario_objective_reachability_test.mjs
node tools/scenario_lint_bridge_test.mjs
node tools/scenario_region_copy_test.mjs
node tools/scenario_paste_region_test.mjs
node tools/scenario_move_region_test.mjs
node tools/scenario_region_copy_bridge_test.mjs
node tools/scenario_v5_regions_test.mjs
node tools/scenario_v6_surface_test.mjs
node tools/scenario_v7_trigger_flow_test.mjs
node tools/scenario_v7_counters_test.mjs
node tools/scenario_v7_cues_test.mjs
node tools/scenario_v7_worker_facing_test.mjs
node tools/scenario_v7_local_bridge_test.mjs
node tools/scenario_v6_local_bridge_test.mjs
node tools/scenario_trigger_reference_edits_test.mjs
node tools/scenario_append_trigger_rows_test.mjs
node tools/scenario_v5_local_bridge_test.mjs
node tools/scenario_template_config_test.mjs
node tools/scenario_template_config_bridge_test.mjs
node tools/scenario_compare_test.mjs
120 node tools/scenario_compare_performance_test.mjs | ^Pass | no errors
node tools/scenario_compare_bridge_test.mjs
node tools/scenario_v5_peer_gate.mjs | real time
node tools/scenario_checkpoint_poll_test.mjs | ^Pass: | no errors
node tools/scenario_v6_peer_gate.mjs | real time
node tools/scenario_v7_peer_gate.mjs | real time
node tools/handicaps_test.mjs
node tools/gather_pace_test.mjs
node tools/seat_eras_test.mjs
node tools/deposit_abundance_test.mjs
node tools/housing_planner_test.mjs
node tools/infrastructure_trial_test.mjs
node tools/ai_mixed_freight_test.mjs
node tools/depot_annex_test.mjs
node tools/invoker_test.mjs
node tools/invoker_depth_test.mjs
node tools/municipal_test.mjs
node tools/freight_research_test.mjs
node tools/economy_research_scope_test.mjs
node tools/prophet_test.mjs
node tools/prophet_spells_test.mjs
node tools/prophet_bridge_test.mjs | real time
node tools/dome_surge_test.mjs
node tools/combined_civilian_powers_test.mjs
node tools/ai_targets_test.mjs
node tools/civilian_research_test.mjs
120 node tools/conquest_ai_benchmark_test.mjs | ^Pass: | no errors
90 node tools/ai_civilian_study_threshold_test.mjs | ^Pass: | no errors
90 node tools/ai_civilian_market_shortfall_test.mjs | ^Pass: | no errors
node tools/economic_personality_test.mjs
# Exact office 2/4/12 replay ran ~203s alongside other local regressions; only the outer timeout is longer.
360 node tools/ai_civilian_tax_investment_test.mjs | ^Pass: | no errors
node tools/civilian_continuity_test.mjs
180 node --max-old-space-size=1024 tools/ai_civilian_elective_upkeep_test.mjs | ^Pass: | no errors
180 node --max-old-space-size=512 tools/civilian_market_repair_queue_test.mjs | ^Pass: | no errors
node tools/civilian_depots_test.mjs
180 node tools/civilian_drop_rescue_test.mjs | ^Pass: | no errors
120 node tools/civilian_drop_rescue_legacy_test.mjs | ^Pass: | no errors
node tools/civilian_claim_buckets_test.mjs --audit-only
node tools/civilian_region_rebuild_test.mjs
180 node tools/civilian_completion_index_test.mjs | ^Pass: | no errors
180 node tools/civilian_single_goal_route_test.mjs | ^Pass: | no errors
180 node tools/civilian_bucket_maintenance_test.mjs | ^Pass: | no errors
node tools/fog_shade_test.mjs
node tools/byte_encoding_test.mjs
node tools/cargo_estimate_memo_test.mjs
node tools/civilian_housing_test.mjs
180 node tools/civilian_housing_rescue_test.mjs | ^Pass: | no errors
120 node tools/civilian_housing_rescue_legacy_test.mjs | ^Pass: | no errors
node tools/civilian_recovery_test.mjs
120 node tools/civilian_haul_reallocation_test.mjs | ^Pass: | no errors
120 node tools/civilian_haul_reallocation_legacy_test.mjs | ^Pass: | no errors
180 node tools/civilian_early_fishing_test.mjs | ^Pass: | no errors
240 node tools/civilian_early_fishing_legacy_test.mjs | ^Pass: | no errors
360 node tools/civilian_cargo_pair_test.mjs | ^Pass: | no errors
360 node tools/civilian_cargo_pair_legacy_test.mjs | ^Pass: | no errors
180 node tools/civilian_worker_exit_test.mjs | ^Pass: | no errors
180 node tools/civilian_worker_exit_legacy_test.mjs | ^Pass: | no errors
node tools/civilian_depot_anchor_test.mjs
node tools/civilian_resource_mix_test.mjs
90 node tools/ai_civilian_incoming_cargo_test.mjs | ^Pass: | no errors
node tools/civilian_survey_test.mjs
90 node tools/ai_civilian_berry_transition_test.mjs | ^Pass: | no errors
240 node --max-old-space-size=1024 tools/civilian_coherent_interaction_test.mjs | ^Pass: | no errors
node tools/civilian_epoch_test.mjs
node tools/government_centers_test.mjs
180 node tools/government_centers_bridge_test.mjs | real time
node tools/workforce_test.mjs
node tools/room_test.mjs | real time
node tools/timeline_test.mjs
node tools/balance_test.mjs
node tools/netplay_test.mjs | real time
node tools/chat_test.mjs
node tools/dispatch_test.mjs
node tools/results_test.mjs
node tools/economy_results_test.mjs | real time
120 node tools/freight_results_test.mjs | real time
180 node --max-old-space-size=512 tools/civilian_loaded_freight_recall_test.mjs | ^Pass: | no errors
90 node tools/market_results_test.mjs | real time
node tools/setup_test.mjs
node tools/hero_status_test.mjs
node tools/hero_melee_test.mjs
node tools/hero_leadership_test.mjs
node tools/workday_test.mjs
node tools/workers_test.mjs
180 node tools/civilian_gathering_lookup_test.mjs | ^Pass: | no errors
120 node tools/worker_sheets_test.mjs | ^Pass: | no errors
node tools/players_test.mjs
node tools/river_valley_test.mjs
node tools/alpine_pass_test.mjs
node tools/willow_marsh_test.mjs
node tools/willow_marsh_peer_gate.mjs | real time
node tools/build_geographic_standard.mjs --check | ^Pass: | no errors
300 node tools/geographic_standard_test.mjs | ^Pass: | no errors
360 node tools/desert_terrain_performance_test.mjs | ^Pass: | no errors
180 node tools/procedural_terrain_performance.mjs | ^Pass: | no errors
60 node tools/world_opening_invariants_test.mjs | ^Pass: | no errors
600 node tools/geographic_standard_peer_gate.mjs | ^Pass: | no errors
node tools/squads_test.mjs
node tools/infantry_balance_test.mjs
node tools/infantry_air_peer_gate.mjs | real time
node tools/infantry_squads_test.mjs
node tools/rifle_budget_test.mjs
node tools/mg_budget_test.mjs
node tools/infantry_squads_bridge_test.mjs
node tools/squad_commands_test.mjs
node tools/frontier_test.mjs
node tools/wildlife_food_test.mjs
120 node tools/wildlife_food_bridge_test.mjs | real time
270 node tools/blueprint_observation_gate.mjs tools/blueprint_observation_tcp_test.mjs tools/blueprint_native_test.gd | ^Pass: all five actual TCP blueprint receipts and strict native visibility of the same fixture$ | no errors
90 node tools/blueprint_observation_test.mjs | ^Pass: exact generic zero-work and positive oil reserve observation, owner/ally unchanged$ | no errors
node tools/airdefense_test.mjs
node tools/manners_test.mjs
node tools/unit_rows_test.mjs
node tools/check.mjs
60 godot --headless --audio-driver Dummy --script tools/model_assignments_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/operations_ui_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/sky_arrivals_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/sound_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/fleet_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/wildlife_food_client_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/wildlife_heading_test.gd | ^Pass: actual native wildlife material frames, 16 headings each horse/cow/sheep/wolf, moving/interpolated/rest headings, cave unchanged, native camera basis | no errors
90 godot --headless --audio-driver Dummy --script tools/seat_color_native_test.gd | ^Pass: editor preview owner palette, hull, infantry sheet, marks and ordinary sprite$ | no errors
90 godot --headless --audio-driver Dummy --script tools/scout_catalog_native_test.gd | ^Pass: actual native tech-tree hides retired Scout every nation; Scout dog still visible under search, historic data/model metadata retained$ | no errors
90 godot --headless --audio-driver Dummy --script tools/building_health_native_test.gd | ^Pass: actual native tech-tree detail health label verified for 369 built-in nation/site combinations$ | no errors
90 godot --headless --audio-driver Dummy --script tools/generic_movement_native_test.gd | ^Pass: actual native Guide speed labels 99$ | no errors
45 godot --headless --audio-driver Dummy --script tools/results_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/economy_results_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/prosperity_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/secondary_deadline_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/nation_panel_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/research_guide_test.gd | ^Pass: | no errors
180 node tools/research_guide_availability_gate.mjs | ^Pass: | no errors
120 node tools/tech_worker_producer_gate.mjs | ^Pass: | real time | no errors
180 node tools/worker_guide_facility_locate_gate.mjs | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/research_navigation_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/initiatives_panel_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/god_battle_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/powerbook_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/powerbook_expanded_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/recruitment_panel_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/districts_panel_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/sunshine_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/terrain_preference_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/terrain_raster_cache_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_surface_edges_settings_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/atmosphere_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/health_display_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/hotkeys_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/hotkey_persistence_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/dashboard_hotkeys_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/field_manual_test.gd | ^Pass: | no errors
150 godot --headless --audio-driver Dummy --script tools/manual_production_help_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/command_card_test.gd | ^Pass: | no errors
180 node tools/paid_research_tooltip_gate.mjs | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/bulk_recruitment_native_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/civilian_production_native_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/mixed_research_queue_test.gd | ^Pass: | no errors
180 node tools/production_population_scope_gate.mjs | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/defense_role_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_trigger_editor_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_objectives_ui_test.gd | ^Pass: | no errors
60 godot --headless --script tools/dispatch_test.gd | Field desk verified | no errors
45 godot --headless --script tools/library_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/unit_models_test.gd | ^Pass: | no errors
godot --headless --script tools/motion_test.gd
35 godot --headless --script tools/replay_test.gd
120 godot --headless --audio-driver Dummy --script tools/placement_native_tcp_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/ordinary_placement_affordability_native_test.gd | ^Pass: | no errors
35 godot --headless --script tools/unit_rows_test.gd | ^Pass: | no errors
35 godot --headless --script tools/nature_test.gd
90 godot --headless --audio-driver Dummy --script tools/nature_resource_cache_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/terrain_relief_test.gd | Terrain relief byte-exact | no errors
90 godot --headless --audio-driver Dummy --script tools/terrain_relief_editor_cache_test.gd | ^Pass: | no errors
480 node tools/terrain_relief_entry_gate.mjs | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/farmland_test.gd | ^Pass: | no errors
360 node tools/neutral_selection_gate.mjs | ^Pass: | no errors
90 node tools/civilian_worker_score_test.mjs | ^Pass: | no errors
120 node tools/civilian_worker_recount_test.mjs | ^Pass: | no errors
480 node tools/minimap_resource_gate.mjs | ^Pass: | no errors
900 node tools/site_geometry_gate.mjs | ^Pass: exact civilian footprint verdicts, paid plans and saved-world parity | no errors
300 node tools/minimap_camera_gate.mjs | ^Pass: | no errors
240 node tools/finite_farms_gate.mjs | ^Pass: | no errors
godot --headless --script tools/crew_test.gd | no errors
45 godot --headless --audio-driver Dummy --script tools/map_seed_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/handicap_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/gather_pace_ui_test.gd | ^Pass: | no errors
150 node tools/gather_tooltip_gate.mjs | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/seat_eras_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/deposit_abundance_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/advanced_tabs_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/housing_planner_ui_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/infrastructure_trial_ui_test.gd | ^Pass: | no errors
120 node tools/road_fog_uncertainty_gate.mjs | ^Pass: | no errors
120 node tools/road_resume_warning_gate.mjs | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/depot_annex_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/invoker_ui_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/magic_icons_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/ai_targets_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/ai_economy_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/workforce_ui_test.gd | ^Pass: | no errors
60 godot --headless --script tools/lobby_test.gd | no errors
45 godot --headless --script tools/match_presets_test.gd | ^Pass: | no errors
45 godot --headless --script tools/setup_share_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/preset_import_archive_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/preset_playtest_notice_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_players_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_player_starts_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_map_setup_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_objects_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_model_preview_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_model_expand_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_v4_objects_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_v4_editor_model_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_draft_sort_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/scenario_facility_cache_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_v3_editor_model_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_library_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_library_recheck_test.gd | ^Pass: exact scenario recheck, bundled/large local bytes, fresh full hash/path/size/UTF checks, original metadata and stale delete semantics | no errors
45 godot --headless --audio-driver Dummy --script tools/caribbean_map_native_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/west_asia_map_native_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/gaul_map_native_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_authoring_panels_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_region_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_region_picker_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_v5_trigger_editor_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_v6_surface_editor_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_playability_ui_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/scenario_editor_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/scenario_v2_editor_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/scenario_playtest_return_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_native_tcp_qa.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_local_seat_help_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_native_v2_tcp_qa.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_eraser_size_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_preview_error_status_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_stock_clear_native_tcp_qa.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_native_v3_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_native_v4_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_shell_native_tcp_qa.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_teams_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_native_v5_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_trigger_reference_native_tcp_qa.gd | ^Pass: | no errors
300 godot --headless --audio-driver Dummy --script tools/scenario_trigger_workbench_native_tcp_qa.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_trigger_workbench_rendered_test.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_v7_trigger_flow_native_tcp_qa.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_v7_trigger_flow_rendered_test.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_v7_counters_native_tcp_qa.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_v7_counters_rendered_test.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_v7_cues_native_tcp_qa.gd | ^Pass: | no errors
650 godot --headless --audio-driver Dummy --script tools/scenario_v7_cues_rendered_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_trigger_seat_repair_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_trigger_map_repair_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_objective_id_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_append_trigger_rows_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_native_template_config_tcp_qa.gd | ^Pass: | no errors
180 node tools/scenario_brush_gate.mjs | ^Pass: exact native brush pointer canvas, ordered edit layers, masks, caps and undo/redo | no errors
360 node tools/scenario_overlay_gate.mjs | ^Pass: native pending overlay call-local layers, exact pixels, paint/erase/undo and lazy preference parity | no errors
480 node tools/scenario_relocation_gate.mjs | ^Pass: native relocation context and actual local TCP authority/export parity | no errors
480 node tools/scenario_thumbnail_gate.mjs | ^Pass: | no errors
360 node tools/production_locate_large_gate.mjs | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_draft_load_regression.gd | ^Pass: native canonical terrain/appearance loading, exact row order, V1–V7, packaged maps, full V6 layer, input/output ownership and document history | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_shapes_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_native_shapes_tcp_qa.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/scenario_compare_map_test.gd | ^Pass: | no errors
480 node tools/scenario_compare_map_gate.mjs | ^Pass: native compare map exact RGB spans, strict ordered bitset, current/cross-size panel sections and unchanged report parity | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_native_compare_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_v6_compare_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_native_authoring_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_bulk_resources_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_bulk_civilian_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_append_seats_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_native_region_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_repeat_region_test.gd | ^Pass: | no errors
480 godot --headless --audio-driver Dummy --script tools/scenario_editor_world_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_world_view_pan_cache_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_canvas_marker_cache_test.gd | ^Pass: | no errors
480 godot --headless --audio-driver Dummy --script tools/scenario_v6_surface_native_tcp_qa.gd | ^Pass: | no errors
900 godot --headless --audio-driver Dummy --script tools/scenario_select_move_native_test.gd | ^Pass: | no errors
900 godot --headless --audio-driver Dummy --script tools/scenario_v7_worker_facing_native_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_paste_region_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_move_region_native_tcp_qa.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_playability_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_objective_lint_native_tcp_qa.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_preview_markers_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/scenario_preview_rgb_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_native_room_tcp_qa.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_room_cancel_native_tcp_qa.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/scenario_export_durable_native_tcp_qa.gd | ^Pass: | no errors
45 godot --headless --script tools/setup_details_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/river_valley_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/alpine_pass_ui_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/willow_marsh_ui_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/geographic_standard_ui_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/lobby_room_test.gd
120 godot --headless --audio-driver Dummy --script tools/lobby_commander_labels_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/room_header_ui_test.gd | ^Pass: | no errors
35 godot --headless --script tools/repair_test.gd | no errors
godot --headless --script tools/kit_test.gd
60 godot --headless --script tools/nations_test.gd | no errors
godot --headless --script tools/fx_test.gd
90 godot --headless --audio-driver Dummy --script tools/submarine_effect_presentation_test.gd | ^Pass: | no errors
35 godot --headless --audio-driver Dummy --script tools/impact_paint_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/magic_vfx_asset_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/unit_effect_paint_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/magic_vfx_capture.gd | ^Pass: | no errors
35 godot --headless --audio-driver Dummy --script tools/fireball_vfx_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/fantasy_vfx_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/dome_surge_native_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/crowd_slots_test.gd | ^Pass:
90 godot --headless --audio-driver Dummy --script tools/render_benchmark_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/trial3d_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy -- --test=renderbench | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/hills_test.gd | ^Pass:
60 godot --headless --script tools/transport_test.gd
60 godot --headless --script tools/battlefield_test.gd | no errors
90 godot --headless --audio-driver Dummy --script tools/submarine_water_presentation_test.gd | ^Pass: | no errors
60 godot --headless --script tools/guide_test.gd | no errors
45 godot --headless --audio-driver Dummy --script tools/guide_ui_test.gd | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/tech_empty_query_regression.gd | ^Signal parity: actual nation/search/filter/reset controls for every nation and three viewports | no errors
120 godot --headless --audio-driver Dummy --script tools/shared_rules_native_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/shared_opening_hero_native_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/shared_opening_hero_prompt_native_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/shared_ready_native_test.gd | ^Pass: | no errors
240 godot --headless --audio-driver Dummy --script tools/ready_context_native_test.gd | ^Pass: | no errors
godot --headless --audio-driver Dummy --script tools/standard_membership_native_test.gd | ^STANDARD CLEAN unknown create | no errors
godot --headless --audio-driver Dummy --script tools/standard_reconnect_native_test.gd | ^STANDARD RECOVERY delayed old terminal | no errors
120 godot --headless --audio-driver Dummy --script tools/host_setup_persistence_test.gd | ^Pass: HOST SETUP SAVED | no errors
120 godot --headless --audio-driver Dummy --script tools/hero_choice_ui_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/civic_recruitment_ui_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/guide_inspector_test.gd | ^Pass: | no errors
180 node tools/housing_guide_national_gate.mjs | ^Pass: | no errors
180 node tools/port_queue_work_guide_gate.mjs | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/tech_preview_test.gd | ^Pass: | no errors
60 godot --headless --script tools/squad_selection_test.gd | no errors
90 godot --headless --audio-driver Dummy --script tools/formation_gesture_native_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/destination_emblems_test.gd | ^Pass: | no errors
60 godot --headless --script tools/control_groups_ui_test.gd | ^Pass: | no errors
360 node tools/control_group_strip_gate.mjs | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/city_views_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/production_navigation_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/worker_dashboard_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/economy_needs_test.gd | ^Pass: | no errors
120 node tools/field_supply_status_gate.mjs | ^Pass: | no errors
240 node tools/worker_locator_live_gate.mjs | ^Pass: | no errors
180 node tools/team_gift_live_gate.mjs | ^Pass: | no errors
180 godot --headless --audio-driver Dummy --script tools/city_journal_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/freight_board_test.gd | ^Pass: | no errors
900 node tools/ui_legacy_profiles_gate.mjs | ^Pass: | no errors
360 node tools/workforce_display_gate.mjs | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/civic_sites_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/civic_register_order_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/civic_budget_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/idle_assignment_ui_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/idle_crew_count_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/airfield_traffic_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/carrier_guide_ui_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/carrier_bulk_compat_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/game_matchup_guide_ui_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/build_finder_test.gd | ^Pass: | no errors
90 godot --headless --audio-driver Dummy --script tools/build_finder_performance_test.gd | ^Pass: | no errors
60 godot --headless --audio-driver Dummy --script tools/town_center_navigation_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/market_reserve_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/market_restock_panel_test.gd | ^Pass: | no errors
120 node tools/market_sell_status_gate.mjs | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/market_queue_native_test.gd | ^Pass: | no errors
120 godot --headless --audio-driver Dummy --script tools/market_policy_selection_native_test.gd | ^Pass: | no errors
60 godot --headless --script tools/islands_test.gd | no errors
35 godot --headless -- --test=strategy | no errors
35 godot --headless -- --test=strategy --civ=4 | no errors
35 godot --headless -- --test=strategy --civ=0 | no errors
35 godot --headless -- --test=strategy --civ=5 | no errors
35 godot --headless -- --test=strategy --civ=6 | no errors
35 godot --headless -- --test=strategy --civ=7 | no errors
35 godot --headless -- --test=strategy --civ=8 | no errors
# The first custom civ, or the shared nation again when there is none.
35 godot --headless -- --test=strategy --civ=9 | no errors
60 godot --headless -- --test=mines --civ=6 | Sea mine laid | no errors
35 godot --headless -- --test=roster | no errors
35 godot --headless -- --test=orders | no errors
35 godot --headless -- --test=branches | no errors
35 godot --headless -- --test=runway | bomber sortie complete | no errors
35 godot --headless -- --test=commands | no errors
60 godot --headless -- --test=watch | Watched match verified | no errors
35 godot --headless --audio-driver Dummy --script tools/hero_card_test.gd | ^Pass: | no errors
35 godot --headless --audio-driver Dummy --script tools/workday_panel_test.gd | ^Pass: | no errors
35 godot --headless --audio-driver Dummy --script tools/build_priority_panel_test.gd | ^Pass: | no errors
45 godot --headless --audio-driver Dummy --script tools/watch_ui_test.gd | ^Pass: | no errors
35 godot --headless -- --test=launch | no errors
35 godot --headless -- --test=groups | Verified per-unit Box formation | no errors
60 godot --headless -- --test=board | Transport loaded | no errors
150 godot --headless -- --test=market | Market card verified | no errors
CHECKS
mv "$out/game.pck" "$out/Age of Nukes.pck"
node tools/pack_list.mjs "$out/Age of Nukes.pck"
cp engine/*.mjs "$out/engine/"
cp ROSTER.md "$out/"
cd "$out"
cp "$(command -v godot)" "$out/health-check"
nonce=$(python3 -c 'import secrets; print(secrets.token_hex(16))')
timeout 50 "$out/health-check" --headless --main-pack 'Age of Nukes.pck' -- --test=controls --ready="$nonce" > smoke.log 2>&1 || { cat smoke.log; exit 1; }
cat smoke.log
grep -q 'Model cycle complete' smoke.log
test "$(cat "$out/ready-$nonce")" = ok
if grep -q 'ERROR:' smoke.log; then exit 1; fi
python3 - "$dest" <<'PY'
import pathlib, sys, zipfile
target = pathlib.Path(sys.argv[1])/'Age-of-Nukes-Update.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for f in ['Age of Nukes.pck','ROSTER.md',*sorted(pathlib.Path('engine').glob('*.mjs'))]:
        z.write(f)
    unpacked = sum(i.file_size for i in z.infolist())
packed = target.stat().st_size
print(target, f'{packed/1e6:.0f} MB to download, {unpacked/1e6:.0f} MB unpacked')
remaining = 512*1024**2 - packed
print(f'Package budget: {packed} bytes packed; {remaining} bytes ({remaining/1024**2:.2f} MiB) remaining to 512 MiB launcher limit')
if packed >= 480*1024**2:
    print('Warning: Windows update is at or above 480 MiB; plan asset headroom before the 512 MiB launcher limit.')
# Installed launchers (tools/launcher/Launcher.cs) refuse anything larger.
if unpacked > 1024**3 or packed > 512*1024**2:
    sys.exit('Too large for the installed launcher')
PY
