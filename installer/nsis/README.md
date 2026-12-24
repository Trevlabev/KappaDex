# KappaDex Studio Windows distribution

NSIS 3.11 Unicode x64 is the canonical wizard for new Windows acceptance candidates. The old Go/PowerShell sources remain for historical recovery; do not use them to publish a new public installer. Do not change existing download pointers before physical Windows approval.

Maintainers use Python 3.11+ and NSIS 3.11 (compiler and stock MUI2 resources). Start with a verified, licensed Windows Electron portable runtime ZIP for the desktop app. On the exact reviewed source commit:

1. Run `python installer/nsis/assemble.py qualified-runtime.zip candidate.zip --donor-sha256 EXACT_SHA256`. The script retains Electron/runtime/license bytes, replaces app resources from Git objects at HEAD, and records the commit and donor.
2. Run `python installer/nsis/build.py candidate.zip --portable --payload-sha256 ZIP_SHA256 --commit FULL_SHA --release RELEASE_LABEL --makensis /path/to/makensis`.
3. Independently extract the resulting setup and use `verify-archive.py` on the extracted directory. Compare the published or transferred EXE against `evidence/build.json`. A Windows consumer must not install Python, NSIS, Electron or Node.
4. Verify wizard appearance, install, launch, same-version repair, upgrade from the prior wizard, app profiles, then uninstall. Legacy installation files and the existing Installed Apps entry remain separate. The wizard never deletes Adventure, local artwork, settings, recordings or rollback copies. The native recording encoder remains a separate consent-based acquisition.

The distribution identifier is stable. Payload folders are keyed by hash. Ownership/drive/path checks are per user; runtime input is not a path to a user project. Custom destinations are dedicated install folders. The licensed first-party wizard graphics are supplied by GreenKappa Labs; do not bundle user Pokémon art.

For the initial runtime donor, the offline archival path in `build.py` verifies the original 816437d Studio release and extracts its exact embedded portable ZIP. Future releases can use a direct verified portable ZIP without involving a Go installer. The existing public candidate remains public until physical acceptance.

### Windows runner amd64 support

The upstream NSIS 3.11 Windows distribution used by Chocolatey does not contain the amd64 Unicode stubs (CI job 159230858372 reported missing `Stubs/zlib-amd64-unicode`). Do not downgrade the installer target to hide that failure. The pinned Debian `nsis-common_3.11-1_all.deb` builds amd64 targets; this is the same package used in the verified Linux cross-compile. The Windows workflow provisions only its hash-verified amd64 stubs/plugins and preserves the upstream compiler. The helper rejects altered packages, unexpected PE architectures and conflicting existing files. This provisioning step was exercised against the exact local package; the Windows workflow must still compile and pass physical install/startup qualification.

### Host compiler path contract
Use build.py for both Windows and Linux. Every branding asset, generated include, payload wildcard and output path is passed as a checked, absolute, compiler-native definition. Runtime install and uninstall paths remain Windows paths. Run `python installer/nsis/build-paths.test.py` to verify Windows/Unix path syntax before invoking MakeNSIS. Exact Beta 7 hosted job 159252855421 passed branding but failed at `build/files.nsh`; the candidate removes the entire relative host-path class. Pinned Linux NSIS 3.11-1 compiled a synthetic path fixture even under a workspace containing spaces. Actual Windows compiler/installer and physical acceptance are still required.
