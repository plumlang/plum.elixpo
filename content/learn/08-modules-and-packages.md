---
title: Modules and packages
nav: Modules and packages
metaTitle: Modules and packages · Learn Plumlang
description: Split Plumlang programs into modules with seed, keep names private with _, start a project with plum new and plum.toml, and use packages from Orchard.
lead: Every file is a module. A folder with a plum.toml is a package. Orchard shares packages.
---

A program of a few hundred lines is easier to read as several files, each
about one thing. In Plumlang there is nothing to set up for that: every
`.plum` file is already a module, and `seed` brings one into another.
When the files become a project, `plum new` gives it a `plum.toml`, a
test and CI, and Orchard, Plumlang's package registry, lets you use other
people's packages and share your own.

## Files are modules

Here is a module, a file named `temperature.plum`:

```plum file=temperature.plum
## Temperatures: converting between scales.

root FREEZING_F = 32.0

branch to_celsius(fahrenheit: float) -> float {
    return (fahrenheit - FREEZING_F) * 5.0 / 9.0
}

branch to_fahrenheit(celsius: float) -> float {
    return celsius * 9.0 / 5.0 + FREEZING_F
}

branch describe(celsius: float) -> str {
    return "{celsius:.1}°C is {_feeling(celsius)}"
}

branch _feeling(celsius: float) -> str {
    if celsius < 10.0 {
        return "cold"
    } else if celsius < 25.0 {
        return "mild"
    }
    return "hot"
}
```

A program in the same folder seeds it with a path that starts with `./`,
and reaches its names through the module's name, the file's name without
`.plum`:

```plum
seed ./temperature

drop(temperature.to_celsius(212.0))
drop(temperature.to_fahrenheit(20.0))
drop(temperature.describe(temperature.to_celsius(50.0)))
drop(temperature.FREEZING_F)
```

```text output
100.0
68.0
10.0°C is mild
32.0
```

- The path is relative to the file that has the `seed`, not to where you
  run `plum`. `seed ./lib/temperature` is `lib/temperature.plum`.
- A module has no special syntax: functions, `root` constants, `plant`
  variables, trees, traits and kinds at its top level are all available to
  the files that seed it.
- The `##` lines at the top document the module, and `##` lines before a
  declaration document that declaration. Editors show them on hover.

### Private names

A name that starts with `_` is private to its module. `_feeling` above is
a helper of `describe`, and other files can't use it:

```plum nocheck
seed ./temperature

drop(temperature._feeling(30.0))
```

```text
main.plum:3:6: error[E0301]: '_feeling' is private to the module 'temperature' (its name starts with '_')
3 | drop(temperature._feeling(30.0))
  |      ^~~~~~~~~~~~~~~~~~~~
1 error
```

The same rule works inside trees: fields and methods starting with `_`
belong to the tree and the trees that extend it. Keeping helpers private
means you can change them later without breaking anyone.

## The forms of seed

```plum
seed math                         # a standard module: math.sqrt(...)
seed net.http as web              # a standard module under another name
seed ./temperature as temp        # a file of yours under another name
seed ./temperature { to_celsius, FREEZING_F }  # names brought in directly

drop(math.sqrt(16.0))
drop(temp.to_fahrenheit(100.0))
drop(to_celsius(FREEZING_F))
drop(type_of(web.text("hi")))
```

```text output
4.0
212.0
0.0
Response
```

- `as` gives the module another name in this file, useful when two
  modules end with the same name or one is long.
- `{ a, b }` brings names in directly, so you write `to_celsius(...)`
  instead of `temperature.to_celsius(...)`. It suits names you use often;
  the dotted form keeps it clear where a name comes from.
- Imports come before every other statement in a file. A `seed` after
  code is error E0215.

## A module loads once

A module's top-level code runs the first time any file seeds it, before
the code of the file that seeded it. However many files seed it, it loads
once, and they all share it: a variable it holds is the same variable for
everyone.

```plum file=counter.plum
drop("counter is loading")

plant count = 0

branch bump() -> int {
    count += 1
    return count
}
```

```plum file=greeter.plum
seed ./counter

branch greet(name: str) {
    counter.bump()
    drop("hello, {name}")
}
```

```plum
seed ./counter
seed ./greeter

drop("main starts")
greeter.greet("Ada")
greeter.greet("Alan")
counter.bump()
drop("count is", counter.count)
```

```text output
counter is loading
main starts
hello, Ada
hello, Alan
count is 3
```

`counter is loading` is printed once, though two files seed `counter`,
and the three bumps all count in the same `count`. Shared module state is
handy for a cache or a configuration loaded once; keep it small, since
anything can change it.

Modules that seed each other in a circle are a compile error that shows
the circle:

```text
b.plum:1:1: error[E0311]: these modules import each other in a circle: a.plum -> b.plum -> a.plum; move what they share into a module of its own
```

The fix is the one the message gives: move what both need into a third
module that both seed.

## Projects: plum new

`plum new NAME` starts a project: a folder that runs, passes its test and
is ready for CI.

```console
$ plum new garden
created garden/ with 8 files

  cd garden
  plum run .
  plum test
```

```text
garden/
├── plum.toml                 the package: name, version, entry, lib
├── README.md
├── .gitignore
├── .gitattributes
├── .github/workflows/ci.yml  check, fmt --check and test on Linux, macOS, Windows
└── src/
    ├── main.plum             the program: plum run . runs it
    ├── garden.plum           the library: what `seed garden` gives others
    └── garden_test.plum      a test of the library
```

A folder with a `plum.toml` is a *package*, and `plum run` and `plum
test` take the folder:

```console
$ plum run garden
Hello, world!
$ plum test garden
garden/src/garden_test.plum
  ok   test_greet

1 passed, 0 failed
```

Inside the folder, the same commands are `plum run .` and `plum test`.

### plum.toml

The manifest `plum new` writes:

```toml
[package]
name = "garden"
version = "0.1.0"
entry = "src/main.plum"
lib = "src/garden.plum"
description = ""
plum = ">=2.4"

[dependencies]
```

| Key | |
|---|---|
| `name` | 2 to 40 lowercase letters, digits and single `-`, starting with a letter |
| `version` | `MAJOR.MINOR.PATCH`, like `0.1.0` |
| `entry` | the program: what `plum run .` runs |
| `lib` | what `seed garden` imports in a project that depends on this one (the `entry` if left out) |
| `plum` | the Plumlang versions it works with |
| `[dependencies]` | packages from Orchard, each with a version range |

Why two files? `entry` is a program: it does things when it runs, like
printing or starting a server. `lib` holds the functions and trees that
other projects use, and does nothing when it loads. A package that is
only a program doesn't need `lib`; a package that is only a library can
make `entry` and `lib` the same file.

Other keys (`license`, `authors`, `repository`, `keywords`) describe the
package for Orchard. The [packages guide](/docs/tools/orchard/#the-manifest-plumtoml)
lists them all, with the rules for names and version ranges.

## Packages from Orchard

[Orchard](/packages/) is Plumlang's package registry. Run these commands
in the project's folder, the one with `plum.toml`:

```console norun
$ plum search greeting
hello-orchard 1.0.0  A friendly greeting: the example package of Orchard
$ plum add hello-orchard
  installed hello-orchard 1.0.0
added hello-orchard ^1.0.0 (1.0.0)
```

`plum add` found the newest version, installed it, wrote the exact
version and its checksum to `plum.lock`, and added a line to
`plum.toml`:

```toml
[dependencies]
hello-orchard = "^1.0.0"
```

`^1.0.0` means "1.0.0 or any later 1.x": versions that promise not to
break your code. Then any file of the project seeds the package by name.
Package names may have `-`, which `seed` can't, so it is written `_`:

```plum nocheck
seed ./garden
seed hello_orchard

drop(garden.greet("world"))
drop(hello_orchard.greet("Ada"))
```

```text
Hello, world!
Hello, Ada, from the orchard!
```

A few rules keep this predictable:

- **Standard modules come first.** `seed json` is always the standard
  module; no package may take its name.
- **Only what you declared.** A file may seed only the packages its
  `plum.toml` lists (E0908, with the hint `plum add NAME`).
- **Locked versions.** Commit `plum.toml` and `plum.lock`. Someone who
  clones the project runs `plum install` and gets exactly the same
  versions, checked against the same checksums.
- `plum remove NAME` takes a package out again.

### Sharing your own

Publishing is a few commands. `plum package` checks the package (the
manifest, `plum check` on every file, the size) and writes a bundle;
`plum publish` runs the same checks and prints a link that opens a
publish request on Orchard's repository:

```console norun
$ plum package
packaged garden 0.1.0: 5 files, 1090 bytes
  ./garden-0.1.0.plumpkg
  sha256 62e98191d622883a0da366d4e84781d255fba3a2e398fff98f0ee666142cc9a9
$ plum publish
```

The [packages guide](/docs/tools/orchard/#publishing) has every step,
including the `repository` key publishing needs and how versions are
yanked.

## Exercises

**1. A module of your own.** Write a module `words.plum` with a function
`shout(text: str) -> str` that gives the text in capitals with `!` at the
end, using a private helper `_bang(text: str) -> str`. Use it from a
program that brings `shout` in directly.

:::answer
The helper starts with `_`, so only `words.plum` can call it:

```plum file=words.plum
branch shout(text: str) -> str => _bang(text.upper())

branch _bang(text: str) -> str => "{text}!"
```

```plum
seed ./words { shout }

drop(shout("plant the seeds"))
```

```text output
PLANT THE SEEDS!
```
:::

**2. In what order?** Each of these three files prints a line when it
loads. What does running `main` print?

```plum file=soil.plum
drop("soil")
```

```plum file=bed.plum
seed ./soil

drop("bed")
```

```plum
seed ./bed
seed ./soil

drop("main")
```

:::answer
`main` seeds `bed` first, and `bed` seeds `soil`, so `soil` loads before
`bed` finishes loading. When `main` then seeds `soil`, it has already
loaded, so it doesn't run again. Last comes `main`'s own code:

```plum
seed ./bed
seed ./soil

drop("main")
```

```text output
soil
bed
main
```
:::

**3. A manifest.** A package named `weather-tools`, version `1.4.0`, has
its program in `app.plum` and its library in `tools/lib.plum`. It uses
the package `hello-orchard`, any `1.x` from `1.0.0`. Write its
`plum.toml`, and the `seed` line another project uses to import it.

:::answer
```toml
[package]
name = "weather-tools"
version = "1.4.0"
entry = "app.plum"
lib = "tools/lib.plum"

[dependencies]
hello-orchard = "^1.0.0"
```

The `-` in the name is written `_` in `seed`, and the module is the
package's `lib` file:

```plum nocheck
seed weather_tools
```
:::

## What's next

A program often waits: for the network, for files, for a timer. The next
chapter, [tasks and channels](/docs/learn/tasks-and-channels/), runs
several things at once without `async`.

The exact rules for modules are in the specification's
[Modules](/docs/language/modules/) section, and the
[packages guide](/docs/tools/orchard/) covers Orchard in full.
