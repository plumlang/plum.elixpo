---
title: Learn Plumlang
nav: Introduction
metaTitle: Learn Plumlang, step by step
description: A step-by-step guide to Plumlang in twelve chapters, from values and types to a command-line tool and a JSON web service, with exercises and answers.
lead: Twelve chapters that take you from the basics to real programs, with runnable examples and exercises.
---

This guide teaches Plumlang properly. Each chapter explains one part of
the language in depth, with complete programs and the exact output they
print, and ends with exercises. The last chapters put it all together in
two real projects: a command-line tool and a JSON web service.

## Before you start

If you are new to Plumlang, take the [tour](/docs/tour/) first: eleven
short pages that show each part of the language once. This guide picks up
from there and goes deeper. If you already know Python, the page
[Plumlang for Python developers](/docs/python/) is a fast way in.

[Install Plumlang](/docs/install/), or use the
[playground](/playground/), which runs Plumlang in your browser. Every
example in the guide is a whole program: copy it into a file and run it
with `plum run file.plum`, or paste it into the playground. The output
shown under each example is exactly what it prints. The examples are
checked against Plumlang 2.4.0.

## The chapters

**The language**

1. [Values and types](/docs/learn/values/): numbers and their arithmetic,
   overflow, conversions, `plant` and `root`, and type inference.
2. [Strings and formatting](/docs/learn/strings/): interpolation, format
   specifiers, slices and the methods of `str`.
3. [Collections](/docs/learn/collections/): lists, maps, sets and
   tuples, `map`, `filter` and `reduce`, and why collections are values.
4. [Control flow and match](/docs/learn/control-flow/): `if` expressions,
   loops and ranges with `step`, and `match` with literals, ranges,
   tuples and `else`.
5. [Functions and closures](/docs/learn/functions/): named arguments,
   recursion, functions as values, and closures.
6. [Trees, traits and kinds](/docs/learn/trees-traits-kinds/): your own
   types, the methods the language calls, and exhaustive `match`.
7. [Optionals and errors](/docs/learn/optionals-and-errors/): `T?`, `??`,
   `?.` and `if plant`, `try` and `catch`, and errors of your own.

**Programs**

8. [Modules and packages](/docs/learn/modules-and-packages/): `seed`,
   projects made with `plum new`, `plum.toml`, and packages from Orchard.
9. [Tasks and channels](/docs/learn/tasks-and-channels/): `spawn`,
   channels, and patterns for doing several things at once.
10. [Testing](/docs/learn/testing/): `plum test`, `assert`, testing
    errors, and running tests in CI.
11. [Building a command-line tool](/docs/learn/cli-tool/): a to-do list
    with commands, flags, a JSON file and tests.
12. [Building a web service](/docs/learn/web-service/): a JSON API with
    `net.http`: routes, validation, middleware and tests.

## Exercises

Each chapter ends with two to four exercises. Try each one before you
open its answer. The answers are programs too, checked like every other
example, and there is usually more than one good way to solve an
exercise: yours doesn't have to match.

## When you get stuck

- `plum check file.plum` lists every mistake in a file without running it.
  Each error has a code, like `E0402`, explained on the
  [error codes](/docs/errors/) page.
- `plum stdlib` lists every function of the standard library with its
  signature, and `plum stdlib json` one module's.
- The [cookbook](/docs/cookbook/) has short recipes for common jobs:
  files, JSON, HTTP, command-line arguments, tests.
- The [language reference](/docs/language/) has the exact rules, and
  questions are welcome in
  [GitHub Discussions](https://github.com/plumlang/plumlang/discussions).

Start with [chapter 1: values and types](/docs/learn/values/).
