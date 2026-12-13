---
title: Cookbook
nav: Introduction
metaTitle: Plumlang cookbook
description: Short Plumlang recipes for everyday tasks. Files, text, lists, CSV and JSON, HTTP clients and servers, command-line programs, tasks and tests.
lead: Short answers to "how do I…", each a complete program you can run.
---

Each recipe is a small, complete program with the output it prints.
Copy one, save it as a `.plum` file and run it with `plum run`; every
program on these pages is checked against Plumlang 2.3. Programs that
read a file show the file first, or make it themselves.

New to Plumlang? The [tour](/docs/tour/) and the
[guide](/docs/learn/) explain the language step by step. Coming from
Python? See [Plumlang for Python developers](/docs/python/).

## Files and folders

- [Read a file line by line](/docs/cookbook/files/#read-a-file-line-by-line)
- [Write and append to a file](/docs/cookbook/files/#write-and-append-to-a-file)
- [Handle a file that isn't there](/docs/cookbook/files/#handle-a-file-that-isnt-there)
- [Walk a directory](/docs/cookbook/files/#walk-a-directory)

## Text

- [Split, join and replace text](/docs/cookbook/text/#split-join-and-replace-text)
- [Count how often each word appears](/docs/cookbook/text/#count-how-often-each-word-appears)
- [Format a table of numbers](/docs/cookbook/text/#format-a-table-of-numbers)
- [Turn text into a number safely](/docs/cookbook/text/#turn-text-into-a-number-safely)

## Lists and maps

- [Sort a list of objects by a field](/docs/cookbook/collections/#sort-a-list-of-objects-by-a-field)
- [Group items into a map](/docs/cookbook/collections/#group-items-into-a-map)
- [Remove duplicates, keeping the order](/docs/cookbook/collections/#remove-duplicates-keeping-the-order)

## CSV, JSON and TOML

- [Read a CSV and sum a column](/docs/cookbook/data/#read-a-csv-and-sum-a-column)
- [Write a CSV file](/docs/cookbook/data/#write-a-csv-file)
- [Parse JSON from a file](/docs/cookbook/data/#parse-json-from-a-file)
- [Build and print JSON](/docs/cookbook/data/#build-and-print-json)
- [Turn objects into JSON and back](/docs/cookbook/data/#turn-objects-into-json-and-back)
- [Read a TOML config file](/docs/cookbook/data/#read-a-toml-config-file)

## HTTP clients and servers

- [Serve JSON](/docs/cookbook/web/#serve-json)
- [Parse JSON from an HTTP API](/docs/cookbook/web/#parse-json-from-an-http-api)
- [Make a POST request with JSON](/docs/cookbook/web/#make-a-post-request-with-json)
- [Give up after a timeout](/docs/cookbook/web/#give-up-after-a-timeout)

## Command-line programs

- [Parse command-line arguments](/docs/cookbook/programs/#parse-command-line-arguments)
- [Read an environment variable with a default](/docs/cookbook/programs/#read-an-environment-variable-with-a-default)
- [Read standard input](/docs/cookbook/programs/#read-standard-input)
- [Print to standard error and exit with a code](/docs/cookbook/programs/#print-to-standard-error-and-exit-with-a-code)
- [Measure how long something takes](/docs/cookbook/programs/#measure-how-long-something-takes)
- [Format dates and times](/docs/cookbook/programs/#format-dates-and-times)
- [Generate random numbers you can repeat](/docs/cookbook/programs/#generate-random-numbers-you-can-repeat)
- [Hash a string, and encode it as Base64 or hex](/docs/cookbook/programs/#hash-a-string-and-encode-it-as-base64-or-hex)

## Tasks and channels

- [Run code concurrently](/docs/cookbook/concurrency/#run-code-concurrently)
- [Handle an error from a task](/docs/cookbook/concurrency/#handle-an-error-from-a-task)
- [Share work out to a pool of tasks](/docs/cookbook/concurrency/#share-work-out-to-a-pool-of-tasks)

## Tests and CI

- [Write a test](/docs/cookbook/testing/#write-a-test)
- [Test that code throws](/docs/cookbook/testing/#test-that-code-throws)
- [Run tests in CI](/docs/cookbook/testing/#run-tests-in-ci)

## Something missing?

Each module of the [standard library](/docs/stdlib/) has a page with its
functions, and `plum stdlib MODULE` lists them in a terminal. Ideas for
new recipes are welcome in
[GitHub Discussions](https://github.com/plumlang/plumlang/discussions).
