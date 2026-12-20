---
title: Install Plumlang
nav: Install
metaTitle: Install Plumlang
description: Install Plumlang with one command, curl | sh on Linux and macOS or irm | iex on Windows, or build plum from source with a C11 compiler and make.
lead: Put the plum binary on your PATH with one command on Linux, macOS or Windows.
---

Plumlang is one program, `plum`, with no dependencies: the compiler, the
virtual machine and the standard library are all inside it.

## Linux and macOS

```bash
curl -fsSL https://plum.elixpo.com/install.sh | sh
```

The script installs `plum` into `~/.plum/bin` and prints the line to add to
your shell profile if that folder isn't on your `PATH`. Builds: Linux x86_64,
arm64 and riscv64 (static, any distribution), and macOS 11 or later (one
universal binary for Apple silicon and Intel).

## Windows

In PowerShell:

```powershell
irm https://plum.elixpo.com/install.ps1 | iex
```

The script installs `plum.exe` into `%LOCALAPPDATA%\Plumlang\bin` and adds
that folder to your user `PATH`; open a new terminal to use it. Builds: x64
and ARM64.

## Check it

```bash
plum version
```

Both installers check the download against the release's `SHA256SUMS` before
installing anything, and change nothing outside the install folder (on
Windows, they also add it to your `PATH`). The same scripts are served from
this site, at [plum.elixpo.com/install.sh](/install.sh) and
[plum.elixpo.com/install.ps1](/install.ps1).

## Settings

Set these environment variables before running an installer:

| Variable | Default | What it sets |
|---|---|---|
| `PLUM_VERSION` | the newest release | The version to install, such as `0.1.0`. |
| `PLUM_INSTALL` | `~/.plum`; on Windows `%LOCALAPPDATA%\Plumlang` | Where to install. The binary goes in its `bin` folder. |

```bash
curl -fsSL https://plum.elixpo.com/install.sh | PLUM_VERSION=0.1.0 PLUM_INSTALL=/opt/plum sh
```

```powershell
$env:PLUM_VERSION = "0.1.0"; irm https://plum.elixpo.com/install.ps1 | iex
```

To uninstall, delete the install folder.

## Package managers

| Manager | Command | Status |
|---|---|---|
| Homebrew | `brew install plumlang/tap/plum` | Available |
| winget | `winget install Elixpo.Plumlang` | In review, not available yet |
| Chocolatey | `choco install plum` | Available ([community repository](https://community.chocolatey.org/packages/plum)) |
| aqua | `aqua g -i plumlang/plumlang` | Available |
| mise | `mise use aqua:plumlang/plumlang` | Available |
| Nix / NixOS | `nix profile install nixpkgs#plum` | In review ([nixpkgs#592489](https://github.com/NixOS/nixpkgs/pull/592489)), not available yet |

Until the nixpkgs package lands, Nix users can build the same package from a
clone of the repository:

```bash
git clone https://github.com/plumlang/plumlang && cd plumlang
nix-build -E 'with import <nixpkgs> {}; callPackage ./packaging/nix/package.nix {}'
./result/bin/plum version
```

Editors, highlighting packages and the GitHub Action are listed in
[Editors and packages](/docs/ecosystem/).

## Build from source

You need a C11 compiler (GCC, Clang or MSVC) and `make`. Nothing else: the
TLS library used for HTTPS is included in the source.

```bash
git clone https://github.com/plumlang/plumlang
cd plumlang
make                 # builds ./plum
make test            # optional: the test suite
./plum version
```

With MSVC on Windows, use CMake:

```bat
cmake -B build && cmake --build build --config Release
```

Then copy `plum` to a folder on your `PATH`.

## Your first program

Save this as `hello.plum`:

```plum
drop("Hello, world!")
```

Check it, then run it:

```bash
plum check hello.plum
plum run hello.plum
```

```text output
Hello, world!
```

## Licence

Plumlang is licensed under the
[Apache License 2.0](https://github.com/plumlang/plumlang/blob/main/LICENSE):
free to use, change and redistribute, commercially or not. The
[Plumlang Commercial License](https://github.com/plumlang/plumlang/blob/main/LICENSES/preferred/LicenseRef-Plumlang-Commercial-1.0)
is an option for those who want a written agreement with Elixpo, for
example for warranty, support or indemnity:
[hello@elixpo.com](mailto:hello@elixpo.com). Programs you write in Plumlang
are yours.
