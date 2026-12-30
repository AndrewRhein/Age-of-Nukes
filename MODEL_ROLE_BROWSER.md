# Model Library by exact appearance role

The All Models menu still opens the complete repository inventory (used and
unused) with the original fuzzy search and category filters. The new **All
appearance roles** selector narrows that inventory to an exact regular
universal gameplay appearance. From Unit Study, **Models for this role** opens
that role directly with the locally current source selected.

The role list keeps a separate row for every indexed nation/style binding,
including when one model file represents more than one source. Worker job
rows are separately previewable but apply the complete outfit family. Rows
show **Current** or **Available** from the local saved appearance, not the
repository's generic used/unused flag. Searching within a role cannot hand off
to a different role merely because that file serves multiple units.

Selecting or previewing a row does not apply it. **Preview in 3D** opens the
existing Unit Study with that row's exact role, source nation and model/style
usage. The existing **Use for all regular nations** / **Restore default**
buttons remain the only way to change or persist that appearance. National
gameplay rules and unique units are untouched. Heroes retain their own gallery;
custom packs retain their own preview and match visuals, never appearing as
regular appearance candidates. The generic repository inventory remains
available for unused and non-selectable models.

## Regression

`godot --headless --audio-driver Dummy --script tools/model_role_browser_test.gd`
(after regular art bake/import) exercises the exact generated role inventory,
multiple role/nation bindings, actual civilian source portraits, native role
selection, the existing Study Apply/restore buttons, stored appearance
round-trip, no packet/stat changes, custom pack isolation and three native
viewport sizes. The existing `tools/library_test.gd` continues to cover the
repository inventory, fuzzy search, categories, styles and general 3D handoff.

## Dec 30 verification

- The exact generated catalog has 53 selectable roles and 373 direct
  appearance bindings (372 distinct role/model-ID pairs). Each was checked
  against its regular source catalog; the same-file dual-source case and a
  model shared by different roles both preserve the correct selected binding.
- Freshly baked all seven original civilian trade-truck portraits into their
  catalog slots and imported them with Godot 4.8. The native regression
  verifies all seven real pictures, the explicit local preference round-trip
  and zero packets/stat changes. It passed at 960×540, 1280×720 and 1920×1080.
- The general repository library regression also passed, and the worker-job
  and hero-gallery handoff patches (#289 and #307) apply cleanly alongside the
  role facet without changing either existing handoff. No nation packs,
  model definitions, or gameplay/engine files were altered.
- The source-backed visual review uses exported native 1280×720 control and
  row rectangles, actual selection state and real baked model portraits.
  It is not a GPU screenshot. Windows launcher/GPU review remains outstanding.
