---
title: Files and folders
nav: Files and folders
metaTitle: Files and folders · Plumlang cookbook
description: Plumlang recipes for files. Read a file line by line, write and append to a file, handle a missing file, and walk a directory tree.
lead: Read, write and walk files with the fs and path modules.
---

Every program on this page makes the files it reads, so you can run it as
it is, and cleans up after itself.

## Read a file line by line

`fs.read` gives the whole file as one string, and `lines()` splits it
into lines without their line breaks. `enumerate()` adds the index.

```plum
seed fs

fs.write("notes.txt", "water the plums\nprune the pear\npick the figs\n")

for i, line in fs.read("notes.txt").lines().enumerate() {
    drop("{i + 1}: {line}")
}

fs.remove("notes.txt")
```

```text output
1: water the plums
2: prune the pear
3: pick the figs
```

A file is read into memory in one go, which is fine for anything up to a
few hundred megabytes. See [fs](/docs/stdlib/fs/).

## Write and append to a file

`fs.write` makes the file, or replaces what was in it. `fs.append` adds
to the end, and makes the file if it isn't there yet.

```plum
seed fs

fs.write("log.txt", "started\n")
fs.append("log.txt", "watered 3 plants\n")
fs.append("log.txt", "done\n")

drop(fs.read("log.txt"))
fs.remove("log.txt")
```

```text output
started
watered 3 plants
done

```

Neither adds a line break for you: end each line with `\n`. (The empty
line in the output is `drop` adding its own line break after the file's
last one.)

## Handle a file that isn't there

Reading a missing file throws an `IOError`. Check first with
`fs.exists`, or catch the error:

```plum
seed fs

if fs.exists("settings.txt") {
    drop(fs.read("settings.txt"))
} else {
    drop("no settings yet")
}

try {
    plant text = fs.read("settings.txt")
    drop(text)
} catch e: IOError {
    drop("could not read it: {e.message}")
}
```

```text output
no settings yet
could not read it: read("settings.txt"): No such file or directory
```

Catching is the safer of the two: the file can disappear between the
check and the read.

## Walk a directory

`fs.list` gives the names in one directory, sorted. To go through a
whole tree, call a function on each directory you find:

```plum
seed fs
seed path

branch walk(dir: str) -> list[str] {
    plant found: list[str] = []
    for name in fs.list(dir) {
        plant full = path.join([dir, name])
        if fs.is_dir(full) {
            found = found + walk(full)
        } else {
            found.push(full)
        }
    }
    return found
}

# A small tree to walk.
fs.make_dir("garden")
fs.make_dir("garden/beds")
fs.make_dir("garden/beds/north")
fs.write("garden/plan.txt", "plan")
fs.write("garden/beds/herbs.txt", "basil")
fs.write("garden/beds/north/roses.txt", "red")

for file in walk("garden") {
    drop(file, len(fs.read(file)))
}

for file in walk("garden") {
    fs.remove(file)
}
fs.remove("garden/beds/north")
fs.remove("garden/beds")
fs.remove("garden")
```

```text output
garden/beds/herbs.txt 5
garden/beds/north/roses.txt 3
garden/plan.txt 4
```

`fs.make_dir` makes one directory, so its parent must exist already;
`fs.remove` deletes a file or an empty directory. See [fs](/docs/stdlib/fs/) and
[path](/docs/stdlib/path/).
