# Age of Nukes desktop launcher

Extract the launcher ZIP once. Run **Age of Nukes Launcher.exe** whenever you play. It includes a playable Windows x64 build. Keep the launcher somewhere permanent. It installs the game per user in `%LOCALAPPDATA%\AgeOfNukes`. No admin rights or separate runtime download is required on Windows 10/11 with .NET Framework 4.8.

## Connect to the private repository

1. Choose **Connect GitHub** and **Open GitHub**. Use your GitHub account with access to AndrewRhein/Age-of-Nukes.
2. Use a fine-grained token restricted to **Only select repositories** and **Age-of-Nukes**. Grant **Contents** read-only access and leave the remaining permissions at their defaults. Choose an expiration you can renew.
3. Paste the token into the launcher's masked field on your own PC. Select **Save and play**. Windows protects the saved token for the current account. Keep it private and out of chat, source control and bug reports.
4. Reopen the launcher to check for updates and play. Hold Shift while opening to change access or play offline. Disconnect removes the local token. Revoke it separately in GitHub settings if needed.

## Update policy

The [desktop workflow](../../.github/workflows/desktop.yml) runs for main pushes and manual dispatches on main. It bakes models, runs simulation and motion tests, exports the Windows content pack and starts it with a matching Godot build and the local simulation engine. Both the controls test and launcher readiness check must pass. It publishes a private GitHub Release named pc-RUN-ATTEMPT containing **Age-of-Nukes-Update.zip**. Only the publish job receives write permission. Keep the main branch, workflows and release access limited to trusted contributors. The game pack and engine scripts are executable code.

The launcher checks the latest published stable release. A commit alone does not replace a running game. Publication must succeed before clients receive a change. Failed builds and connectivity issues leave the previous version playable. No release yet? Check [Windows game update](https://github.com/AndrewRhein/Age-of-Nukes/actions/workflows/desktop.yml) and its run logs. GitHub Actions must be enabled. Use **Run workflow** on main to publish the current revision. Every client in a multiplayer match should use the same build.

The launcher checks the GitHub asset length and SHA-256 digest, restricts package paths, and stages a new game folder before starting it. It waits up to 45 seconds for the authenticated local game service to reach the menu. If the startup check fails, the previous game starts and the rejected tag is skipped. The launcher retains the bundled build and the last good version. Later crashes or gameplay bugs require a new release. Launching the inner game executable directly skips update checks.

The launcher, Godot 4.8 Windows x64 executable and Node 22.17.0 runtime are fixed in the initial download. A change to those binaries or the launcher itself needs a new launcher distribution. The content channel covers graphics, GDScript, game data and engine/*.mjs. Preview builds are unsigned.

## Rebuild

Build a standalone game folder following the repository README. Copy the files from the tested update ZIP over that folder and preserve the runtime licenses. Package exactly the following files at the root of a seed ZIP with no directory entries.

- Age of Nukes.exe, Age of Nukes.pck, Readme.txt and ROSTER.md
- Godot-COPYRIGHT.txt, Godot-LICENSE.txt, Sans-License.txt and Serif-License.txt
- engine/node.exe, engine/LICENSE and engine/*.mjs

Update the Seed constant to match a new base revision when shipping a different bundled game. Compile against Microsoft's .NET Framework 4.8 reference assemblies. Mono's default profile includes newer methods that can fail at startup on Windows. Use the checked-in build script with Mono and the [Microsoft.NETFramework.ReferenceAssemblies.net48 package](https://www.nuget.org/packages/Microsoft.NETFramework.ReferenceAssemblies.net48/1.0.3) unpacked locally. From the repository root run the following commands with your seed and update archives.

```bash
export NET48_REF="/path/to/unpacked-package/build/.NETFramework/v4.8"
bash tools/launcher/build.sh game.zip Age-of-Nukes-Update.zip ../launcher-output
```

Distribute only the launcher executable. A previous launcher that crashes before startup must be replaced manually.

Smoke-test the GUI and a connected update on Windows before distributing a new launcher. Tests use temporary folders and synthetic release metadata without requiring repository credentials.
