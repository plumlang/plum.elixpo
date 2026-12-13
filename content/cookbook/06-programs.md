---
title: Command-line programs
nav: Command-line programs
metaTitle: Command-line programs · Plumlang cookbook
description: Plumlang recipes for command-line programs. Parse arguments, read environment variables and standard input, exit with an error code, time code, format dates.
lead: Arguments, input, exit codes, clocks, dates, random numbers and hashes.
---

## Parse command-line arguments

`os.args()` gives the words after the program's file name, as a
`list[str]`. Walk through them, taking options out as you go:

```plum file=greet.plum
seed os

plant loud = bad
plant times = 1
plant names: list[str] = []

plant args = os.args()
plant i = 0
while i < len(args) {
    plant arg = args[i]
    if arg == "--loud" {
        loud = good
    } else if arg == "--times" and i + 1 < len(args) {
        i += 1
        times = try int(args[i]) ?? 1
    } else {
        names.push(arg)
    }
    i += 1
}

if len(names) == 0 {
    names.push("world")
}
for _ in 0..times {
    plant line = "Hello, {names.join(" and ")}!"
    drop(if loud { line.upper() } else { line })
}
```

```console
$ plum run greet.plum
Hello, world!
$ plum run greet.plum Ada Grace
Hello, Ada and Grace!
$ plum run greet.plum --loud --times 2 Ada
HELLO, ADA!
HELLO, ADA!
```

A `while` loop, rather than `for`, lets an option like `--times` take the
next word as its value. See [os](/docs/stdlib/os/), and the
[command-line tool chapter](/docs/learn/cli-tool/) of the guide for a
bigger example.

## Read an environment variable with a default

`os.env` gives a `str?`: `none` when the variable isn't set.

```plum
seed os

plant port = try int(os.env("GARDEN_PORT") ?? "8080") ?? 8080
plant mode = os.env("GARDEN_MODE") ?? "development"
drop("port {port}, {mode} mode")
```

```text output
port 8080, development mode
```

`try` also covers a variable that is set to something that isn't a
number.

## Read standard input

`io.read_all()` reads everything; `io.read_line()` reads one line, and
gives `none` at the end of the input:

```plum norun
seed io

plant words = 0
plant lines = 0
while good {
    plant line = io.read_line()
    if plant text = line {
        lines += 1
        words += len(text.split())
    } else {
        break
    }
}
drop("{lines} lines, {words} words")
```

```console norun
$ printf 'the plum tree\nis in flower\n' | plum run wc.plum
2 lines, 6 words
```

To ask a person a question, `ask("Name? ")` prints the prompt and gives
the line they type, or `none` at the end of input. See
[io](/docs/stdlib/io/).

## Print to standard error and exit with a code

`drop` writes to standard output. Messages about problems belong on
standard error, with `io.write_err`, and `exit(code)` ends the program
with an exit code: 0 for success, anything else for failure.

```plum file=need-args.plum
seed io
seed os

if len(os.args()) == 0 {
    io.write_err("usage: plum run need-args.plum FILE...\n")
    exit(2)
}
drop("{len(os.args())} files to read")
```

```console
$ plum run need-args.plum a.txt b.txt
2 files to read
$ plum run need-args.plum
usage: plum run need-args.plum FILE...
```

The second run exits with code 2, which a shell sees as `$?` and a CI job
as a failed step. An error the program doesn't catch also ends it, with
code 1 and a stack trace.

## Measure how long something takes

`time.clock()` is a clock that never goes back, in seconds, for
measuring. `time.now()` is the time of day, for timestamps.

```plum
seed time

branch slow_sum(n: int) -> int {
    plant total = 0
    for i in 0..n {
        total += i
    }
    return total
}

plant start = time.clock()
plant result = slow_sum(1_000_000)
time.sleep(0.05)
plant seconds = time.clock() - start

drop(result)
drop(seconds >= 0.05)
```

```text output
499999500000
good
```

To print it, format the number: `drop("took {seconds * 1000:.1} ms")`.
The time differs from run to run, which is why this page only checks it.

## Format dates and times

`time.format` writes a time (seconds since 1970) with a pattern;
`time.parts` takes it apart. Both use local time unless `utc: good`.

```plum
seed time

plant t = 1767225600.0     # 2026-01-01 00:00:00 UTC

drop(time.format(t, utc: good))
drop(time.format(t, "%A %d %B %Y, %H:%M", utc: good))
drop(time.format(t + 90 * 60, "%Y-%m-%dT%H:%M:%SZ", utc: good))

plant parts = time.parts(t, utc: good)
drop(parts["year"], parts["month"], parts["weekday"])
```

```text output
2026-01-01 00:00:00
Thursday 01 January 2026, 00:00
2026-01-01T01:30:00Z
2026 1 4
```

For the current time, use `time.format(time.now())`. Weekdays count from 1 for Monday.
See [time](/docs/stdlib/time/).

## Generate random numbers you can repeat

`math.random_int(low, high)` includes both ends. Seed the generator with
`math.seed_random` to get the same numbers on every run, for tests and
simulations:

```plum
seed math

math.seed_random(42)
plant rolls: list[int] = []
for _ in 0..5 {
    rolls.push(math.random_int(1, 6))
}
drop(rolls)

math.seed_random(42)
drop(math.random_int(1, 6))
```

```text output
[1, 1, 6, 6, 5]
1
```

Without `seed_random`, every run is different. For identifiers, use
[uuid](/docs/stdlib/uuid/)'s `uuid.v4()` instead, which uses the
system's secure random source.

## Hash a string, and encode it as Base64 or hex

```plum
seed base64
seed hash
seed hex

drop(hash.sha256("plum"))
drop(base64.encode("plum garden"))
drop(base64.decode("cGx1bSBnYXJkZW4="))
drop(base64.encode_url("a+b/c?"))
drop(hex.encode("plum"))
```

```text output
0467255695084cc12ffe0c55105907f74a9c189314b9fe87b878eb6fee787b99
cGx1bSBnYXJkZW4=
plum garden
YStiL2M_
706c756d
```

See [hash](/docs/stdlib/hash/), [base64](/docs/stdlib/base64/) and
[hex](/docs/stdlib/hex/).
