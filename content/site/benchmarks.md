---
title: Benchmarks
nav: Benchmarks
metaTitle: "Plumlang benchmarks: speed against CPython, Lua and Node.js"
description: "How fast Plumlang is, and how it is measured: the benchmark programs, the method, the published results of each release against CPython 3.14, Lua and Node.js, and what Plumlang is not fast at."
lead: What the benchmarks measure, how, what each release published, and where Plumlang is slow.
---

Every number on this page is copied from a file in the
[plumlang repository](https://github.com/plumlang/plumlang), and each one
says which file and which release it comes from. Nothing here was measured
for the website. The full record, with every change that was tried and
kept or dropped, is
[bench/README.md](https://github.com/plumlang/plumlang/blob/main/bench/README.md).

The paper [*Static Types, Fast Bytecode*](https://arxiv.org/abs/2612.35530) (arXiv:2612.35530)
explains how the VM uses static types to run fewer instructions, and
measures each step against CPython and Node.js.

## What is measured

Each benchmark is a Plumlang program in
[`bench/`](https://github.com/plumlang/plumlang/tree/main/bench), with the
same program written for CPython (`bench/python/`), Lua (`bench/lua/`) and
Node.js (`bench/node/`). The descriptions are bench/README.md's.

| Benchmark | What it exercises |
|---|---|
| [`fib`](https://github.com/plumlang/plumlang/blob/main/bench/fib.plum) | function calls: fib(30), about 2.7 million calls |
| [`loop`](https://github.com/plumlang/plumlang/blob/main/bench/loop.plum) | a 20-million-step range loop with int arithmetic |
| [`collatz`](https://github.com/plumlang/plumlang/blob/main/bench/collatz.plum) | while loops, `//` and `%`, comparisons |
| [`mandelbrot`](https://github.com/plumlang/plumlang/blob/main/bench/mandelbrot.plum) | float arithmetic in nested loops |
| [`strings`](https://github.com/plumlang/plumlang/blob/main/bench/strings.plum) | interpolation with formats, `len` |
| [`dispatch`](https://github.com/plumlang/plumlang/blob/main/bench/dispatch.plum) | 3 million method calls through a trait, and a method changing its object |
| [`jsondoc`](https://github.com/plumlang/plumlang/blob/main/bench/jsondoc.plum) | `json.stringify` and `json.parse` of a 20,000-record document, five times, and walking the result |
| [`textbuild`](https://github.com/plumlang/plumlang/blob/main/bench/textbuild.plum) | building text: `+=` a line at a time (20,000 lines), and `join` of 600,000 pieces |
| [`words`](https://github.com/plumlang/plumlang/blob/main/bench/words.plum) | counting the words of a 1,000,000-word text in a `map[str, int]` |
| [`cart`](https://github.com/plumlang/plumlang/blob/main/bench/cart.plum) | 4 million method calls through a trait on 2,000 objects of four trees |
| [`lists`](https://github.com/plumlang/plumlang/blob/main/bench/lists.plum) | lists and maps handed to functions, a grid read by column, words grouped in a `map[str, list[str]]` |

Lua has no JSON in its standard library, so `jsondoc` has no Lua version.
`lists` was added during 2.3 and is not in the results tables below.

Two network programs are measured separately:
[`bench/net/idle.plum`](https://github.com/plumlang/plumlang/blob/main/bench/net/idle.plum)
(10,000 idle TCP connections) and
[`bench/net/http_server.plum`](https://github.com/plumlang/plumlang/blob/main/bench/net/http_server.plum)
with its load generator
[`http_load.py`](https://github.com/plumlang/plumlang/blob/main/bench/net/http_load.py).

## How it is measured

[`bench/run.py`](https://github.com/plumlang/plumlang/blob/main/bench/run.py)
runs each benchmark once in every language whose interpreter is installed,
and checks that it prints exactly what the Plumlang version prints. A
program whose output differs is reported as wrong and not timed. Then it
runs each one again and keeps the fastest run (three by default, `--runs N`
for more). A missing interpreter is skipped with a note; for Lua it takes
the first of `lua5.4`, `lua`, `luajit` and `lua5.3` it finds.

To reproduce the tables on your own machine, from a plumlang checkout with
Python 3, and Lua and Node.js if you want them compared:

```sh
make                                   # release build, -O2
python3 bench/run.py                   # ./plum against everything installed
python3 bench/run.py --runs 7 --only words,cart
python3 bench/run.py --json out.json   # also write the results as JSON
```

The binaries a release ships are built with `make release-pgo`
(link-time and profile-guided optimisation); build that to compare with
what users run.

**Machine noise.** Results depend on the machine, so compare runs made on
the same one. The tables below were measured on a laptop that was busy
with other work. bench/README.md also shows that the position of the
virtual machine's run loop in memory moved some benchmarks by up to 23%
with the same instructions, until 2.3 aligned it ("Code placement"). Treat
differences of a few percent as noise.

### The CI bench job

The [Bench workflow](https://github.com/plumlang/plumlang/actions/workflows/bench.yml)
([`.github/workflows/bench.yml`](https://github.com/plumlang/plumlang/blob/main/.github/workflows/bench.yml))
runs on every pull request and every push to `main`, on a GitHub-hosted
Linux runner. On a pull request it builds `main` too and runs the two
binaries in turn on the same runner, seven times each, swapping which goes
first every pair, and compares the medians. It fails if a benchmark is
more than 15% and more than 0.02 s slower than `main`. Python, Lua and
Node.js times are recorded for reference and never fail the check. Each
run uploads its results as the `bench-results` artifact.

## Results by release

The ratios say how many times longer the other language took: above 1,
Plumlang is faster. All of them are against the same Plumlang build on
the same machine.

```chart
title: Times as fast as CPython 3.14 (above the line at 1×, Plumlang is faster)
series: 2.2.0 | 2.3.0
mark: 1
cart | 1.62 | 3.55
collatz | 3.92 | 4.05
dispatch | 1.07 | 3.2
fib | 1.19 | 1.29
jsondoc | 0.99 | 0.99
loop | 3.52 | 3.64
mandelbrot | 5.49 | 5.73
strings | 1.17 | 1.12
textbuild | 0.96 | 6.71
words | 1.13 | 1.1
```

| Benchmark | 2.2.0 | 2.3.0 |
|---|---|---|
| cart | 1.62× | 3.55× |
| collatz | 3.92× | 4.05× |
| dispatch | 1.07× | 3.20× |
| fib | 1.19× | 1.29× |
| jsondoc | 0.99× | 0.99× |
| loop | 3.52× | 3.64× |
| mandelbrot | 5.49× | 5.73× |
| strings | 1.17× | 1.12× |
| textbuild | 0.96× | 6.71× |
| words | 1.13× | 1.10× |

Sources: the "Results" table of bench/README.md as published in
[2.2.0](https://github.com/plumlang/plumlang/blob/v2.2.0/bench/README.md#results)
and in [2.3.0](https://github.com/plumlang/plumlang/blob/v2.3.0/bench/README.md#results).
The 2.3.0 table was measured partway through 2.3 and predates its later
speed-ups (see 2.3.0 below), so for `fib`, `loop`, `collatz`,
`mandelbrot`, `strings` and `lists` the released 2.3.0 is faster than this
table shows.

### 2.2.0

Linux x86_64, Intel Core i5-13450HX, Plumlang built with GCC 15.2 at
`-O2`; Python 3.14.4, Lua 5.3 (LuaTeX 1.22's `texlua`), Node.js 24.21;
fastest of five runs
([bench/README.md at v2.2.0](https://github.com/plumlang/plumlang/blob/v2.2.0/bench/README.md#results)):

| Benchmark | plum | CPython 3.14 | | Lua 5.3 | | Node.js 24 | |
|---|---|---|---|---|---|---|---|
| cart | 0.307 s | 0.498 s | 1.62× | 0.332 s | 1.08× | 0.038 s | 0.12× |
| collatz | 0.581 s | 2.278 s | 3.92× | 0.759 s | 1.31× | 0.246 s | 0.42× |
| dispatch | 0.264 s | 0.283 s | 1.07× | 0.264 s | 1.00× | 0.033 s | 0.13× |
| fib | 0.049 s | 0.059 s | 1.19× | 0.049 s | 1.00× | 0.025 s | 0.50× |
| jsondoc | 0.239 s | 0.236 s | 0.99× | - | | 0.119 s | 0.50× |
| loop | 0.199 s | 0.702 s | 3.52× | 0.189 s | 0.95× | 0.048 s | 0.24× |
| mandelbrot | 0.159 s | 0.876 s | 5.49× | 0.196 s | 1.23× | 0.033 s | 0.21× |
| strings | 0.142 s | 0.167 s | 1.17× | 0.128 s | 0.90× | 0.046 s | 0.32× |
| textbuild | 0.322 s | 0.308 s | 0.96× | 0.295 s | 0.92× | 0.054 s | 0.17× |
| words | 0.274 s | 0.310 s | 1.13× | 0.188 s | 0.69× | 0.261 s | 0.95× |

What 2.2.0 changed
([CHANGELOG, v2.2.0](https://github.com/plumlang/plumlang/blob/main/CHANGELOG.md#v220--2026-11-24)):
typed instructions for int and float code made `collatz` 2.2 times,
`mandelbrot` 2.1 times and `loop` 1.4 times as fast (#118); release
binaries built with LTO and PGO made method dispatch (`cart`, `dispatch`)
17% faster than `-O2`, and `collatz`, `fib`, `jsondoc` and `words` 11–12%
faster (#115). 2.2.0 also added the Lua and Node.js versions, four
benchmarks and the CI job (#116).

### 2.3.0

The same machine and versions, fastest of five runs; `textbuild` was
measured after #148 and the rest after #119, both part of 2.3
([bench/README.md at v2.3.0](https://github.com/plumlang/plumlang/blob/v2.3.0/bench/README.md#results),
unchanged in 2.4.0):

| Benchmark | plum | CPython 3.14 | | Lua 5.3 | | Node.js 24 | |
|---|---|---|---|---|---|---|---|
| cart | 0.142 s | 0.505 s | 3.55× | 0.339 s | 2.39× | 0.039 s | 0.28× |
| collatz | 0.583 s | 2.361 s | 4.05× | 0.768 s | 1.32× | 0.250 s | 0.43× |
| dispatch | 0.089 s | 0.286 s | 3.20× | 0.268 s | 3.00× | 0.034 s | 0.38× |
| fib | 0.046 s | 0.059 s | 1.29× | 0.050 s | 1.08× | 0.026 s | 0.58× |
| jsondoc | 0.250 s | 0.248 s | 0.99× | - | | 0.128 s | 0.51× |
| loop | 0.206 s | 0.750 s | 3.64× | 0.192 s | 0.93× | 0.050 s | 0.25× |
| mandelbrot | 0.155 s | 0.887 s | 5.73× | 0.200 s | 1.29× | 0.035 s | 0.23× |
| strings | 0.149 s | 0.167 s | 1.12× | 0.130 s | 0.87× | 0.050 s | 0.34× |
| textbuild | 0.046 s | 0.312 s | 6.71× | 0.307 s | 6.62× | 0.057 s | 1.23× |
| words | 0.287 s | 0.317 s | 1.10× | 0.190 s | 0.66× | 0.263 s | 0.92× |

Over the whole suite, 2.3 is about 2.2 times as fast as 2.2.0 built the
same way, from 1.1 times on library-bound programs to 7 times on building
text ([CHANGELOG, v2.3.0](https://github.com/plumlang/plumlang/blob/main/CHANGELOG.md#v230--2026-11-26)).
Each change, as the 2.3.0 changelog gives it:

| Change | Effect |
|---|---|
| Fixed field offsets and direct method calls (#119) | `dispatch` 3 times and `cart` 2.2 times as fast |
| Cheaper function calls (#120) | `fib` 2.3 times as fast, `collatz` 1.28, `cart` 1.16, `mandelbrot` 1.11 times |
| Fewer reference counts (#122) | `strings` 1.56–1.75 times as fast, `lists` 1.48–1.57, `jsondoc` 1.05–1.10 times |
| Superinstructions (#123), `make` build | `loop` 2.9 times as fast, `collatz` 1.5, `mandelbrot` 1.27, `lists` 1.19 times |
| Adding to a string in place (#148) | `textbuild` 0.32 s to 0.05 s; with 200,000 lines, 57 s to 0.46 s |

Several of these came after the 2.3.0 table above. bench/README.md
measured the later ones against CPython 3.14 on the same machine, for the
benchmarks they changed:

| Benchmark | plum | CPython 3.14 | | When (bench/README.md, 2.3.0) |
|---|---|---|---|---|
| fib | 0.018–0.019 s | 0.057 s | 3.07–3.09× | after #120, "Calls (#120)" |
| strings | 0.084 s | 0.164 s | 1.94× | after #122, "Reference counts (#122)" |
| lists | 0.151 s | — | 3.2× | after #123, "Superinstructions (#123)" |
| loop | 0.069 s | 0.699 s | 10.2× | after #123 |
| collatz | 0.296 s | — | 7.7× | after #123 |
| mandelbrot | 0.109 s | — | 7.8× | after #123 |

After #122, `lists` and `strings` were also 1.72 and 1.50 times as fast as
Lua 5.3; after #123, Node.js took 0.245 s on `collatz`, against Plumlang's
0.296 s. A dash means the file gives the ratio but not CPython's time.
No full table of 2.3.0 as released has been published.

### 2.4.0

2.4.0 is the language-polish release, and its
[changelog](https://github.com/plumlang/plumlang/blob/main/CHANGELOG.md#v240--2026-12-13)
reports no change in speed. Its new tail calls through `if` and `match`
arms don't change these benchmarks (bench/README.md, "Calls (#120)").
No new measurements were published for it.

### Networking

Linux x86_64, GCC 15.2 `-O2`, as published in bench/README.md since 2.1.4
(["Idle connections"](https://github.com/plumlang/plumlang/blob/main/bench/README.md#idle-connections)
and ["HTTP"](https://github.com/plumlang/plumlang/blob/main/bench/README.md#http)):

| Measurement | Result |
|---|---|
| Open 10,000 TCP connections that then idle | 0.16 s |
| A new connection while they idle | 0.2 ms |
| Memory for all of it, both ends of every connection | 84 MB |
| `net.http`, `/hello/:name` (text), 8 clients, one server thread | 126,832 requests/s, p99 0.12 ms |
| `net.http`, `/api/item/:id` (JSON) | 112,305 requests/s, p99 0.16 ms |

One Python client manages about 20,000 requests a second, so the HTTP
numbers are partly the clients'.

## What Plumlang is not fast at

- **There is no JIT.** Plumlang compiles to bytecode and interprets it.
  Node.js compiles hot code to machine code, and in the 2.3.0 table it is
  faster than Plumlang on every benchmark but `textbuild`: 2.3 to 4.3 times
  on arithmetic and method calls, and close on `words` (0.92×). A native compiler is planned for 3.0
  ([roadmap](https://github.com/plumlang/plumlang/issues/36)).
- **Hashing and allocating strings.** `words` is level with CPython
  (1.10×) and behind Lua 5.3's interpreter (0.66×): its time goes into
  hashing and allocating strings.
- **Work done in the library.** `jsondoc` is level with CPython (0.99× in
  both releases). Benchmarks that spend their time in the standard library,
  allocating or counting references (`jsondoc`, `strings`, `textbuild`,
  `words`) gain little from a faster interpreter, and 2.3's speed-ups
  gained least on library-bound programs (1.1 times).
- **Plain loops against Lua.** In the 2.3.0 table, Lua 5.3 is slightly
  ahead on `loop` (0.93×) and `strings` (0.87×); both were made faster
  after that table, and no newer Lua comparison is published.
- **One core.** Tasks take turns on one thread (spec section 12), and so does the HTTP server
  measured above; multicore tasks are planned for 3.0.
- **Not every platform gets every optimisation.** Linux x86_64 and arm64
  and macOS arm64 release binaries have LTO and PGO; Linux riscv64 and
  macOS x86_64 have LTO alone, and Windows has MSVC's LTCG without PGO
  (bench/README.md). All the numbers here are from Linux x86_64.

bench/README.md also records what was tried and not kept, such as
computed-goto dispatch, 8-byte NaN-boxed values (less memory, not
reliably faster) and a register-based VM, with the measurements that
decided each.
