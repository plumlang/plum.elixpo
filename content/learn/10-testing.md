---
title: Testing
nav: Testing
metaTitle: Testing with plum test · Learn Plumlang
description: Write and run tests in Plumlang with plum test. Test files and test_ functions, assert messages, test.throws, filters, JSON reports and CI.
lead: Tests are ordinary Plumlang functions, and plum test runs them all.
---

A test is a function that checks some code and complains when the code is
wrong. Plumlang has no test framework to install and no new syntax to
learn. The rules are small:

- Tests live in files whose names end in `_test.plum`.
- A test is a top-level `branch` whose name starts with `test_`, with no
  parameters and no result.
- A test passes when it returns, and fails when an error escapes it.
- `plum test` finds the test files and runs every test in them.

## A module to test

Here is a small module, `grades.plum`, with two functions: one turns a
score into a letter, the other averages a list of scores.

```plum file=grades.plum
## Letter grades for scores out of 100.

branch letter(score: int) -> str {
    if score < 0 or score > 100 {
        throw ValueError("a score is 0 to 100, not {score}")
    }
    return match score {
        90..=100 => "A"
        80..90 => "B"
        70..80 => "C"
        else => "F"
    }
}

branch average(scores: list[int]) -> float {
    plant total = 0
    for s in scores {
        total += s
    }
    return total / len(scores)
}
```

## The first tests

Its tests go in `grades_test.plum`, next to it. The test file imports the
module with `seed ./grades`, the same way a program would:

```plum file=grades_test.plum
seed ./grades

branch test_letters() {
    assert(grades.letter(95) == "A")
    assert(grades.letter(80) == "B", "80 is the first B")
    assert(grades.letter(12) == "F")
}

branch test_average() {
    plant avg = grades.average([70, 80, 90])
    assert(avg == 80.0, "average is {avg}")
}
```

`assert(condition, message)` does nothing when the condition is `good`. When
it is `bad`, it throws an `AssertError` with the message, and the test
fails. Run the tests from the folder that holds the files:

```console
$ plum test
grades_test.plum
  ok   test_letters
  ok   test_average

2 passed, 0 failed
```

`plum test` with no arguments searches the current folder and every
folder under it for `*_test.plum` files. Give it a folder or a file to run
fewer: `plum test tests/` or `plum test grades_test.plum`.

## A test that fails

What is the average of no scores at all? Let's ask, in a second test file:

```plum file=edge_test.plum
seed ./grades

branch test_average_of_nothing() {
    drop("averaging an empty list")
    plant avg = grades.average([])
    assert(avg == 0.0, "average is {avg}")
}
```

```console
$ plum test
edge_test.plum
  FAIL test_average_of_nothing
       edge_test.plum:6: AssertError: assertion failed: average is nan
         in test_average_of_nothing, line 6
       output:
         averaging an empty list
grades_test.plum
  ok   test_letters
  ok   test_average

2 passed, 1 failed
```

The report says which test failed, the file and line of the failed check,
the message, the calls that led there, and what the test printed (the
`drop` line). Output from tests that pass is not shown, so a `drop` in a
test is a cheap way to see what is going on when it fails.

The message is what makes the report useful. `assert(avg == 0.0)` alone
would say only `assertion failed`; `"average is {avg}"` says what the value
actually was. Here it is `nan`: `/` always gives a `float`, and `0 / 0` as
floats is "not a number", not an error. The test found a real bug. Fix the
module so an empty list averages to `0.0`:

```plum file=grades.plum
## Letter grades for scores out of 100.

branch letter(score: int) -> str {
    if score < 0 or score > 100 {
        throw ValueError("a score is 0 to 100, not {score}")
    }
    return match score {
        90..=100 => "A"
        80..90 => "B"
        70..80 => "C"
        else => "F"
    }
}

branch average(scores: list[int]) -> float {
    if len(scores) == 0 {
        return 0.0
    }
    plant total = 0
    for s in scores {
        total += s
    }
    return total / len(scores)
}
```

```console
$ plum test
edge_test.plum
  ok   test_average_of_nothing
grades_test.plum
  ok   test_letters
  ok   test_average

3 passed, 0 failed
```

The exit code of `plum test` is 0 when every test passed and 1 when any
failed, which is all a CI system needs to know.

## Checking that code throws

`letter(101)` should throw a `ValueError`. To test that, `seed test` and
hand the code to `test.throws` as a function. It runs the function and
gives back the error it threw; if nothing was thrown, the test fails with
`expected an error, but none was thrown`.

```plum file=errors_test.plum
seed test
seed ./grades

branch test_score_out_of_range() {
    plant e = test.throws(() => {
        grades.letter(101)
    })
    assert(e is ValueError, "got a {type_of(e)}")
    assert(e.message.contains("101"), e.message)
}

branch test_negative_score() {
    plant e = test.throws(() => {
        grades.letter(-1)
    })
    assert(e is ValueError, "got a {type_of(e)}")
}
```

`e is ValueError` checks which tree the error is, and `e.message` is its
text. Checking a word of the message, not all of it, keeps the test from
breaking when the wording improves.

## Running some of the tests

`--filter` runs only the tests whose name contains some text, which is
handy while you work on one thing:

```console
$ plum test --filter range
errors_test.plum
  ok   test_score_out_of_range

1 passed, 0 failed
```

`--json` prints the same report as one JSON object, for editors and
scripts:

```console
$ plum test --json --filter letters
{
  "tests": [
    {"file": "grades_test.plum", "name": "test_letters", "line": 3, "passed": true}
  ],
  "broken": [],
  "passed": 1,
  "failed": 0
}
```

A failed test there also has an `error` (its tree, message, file, line and
trace) and the `output` it printed. The [testing guide](/docs/tools/test/)
lists every field.

## Each test starts fresh

Every test runs in a program of its own. The test file and the modules it
imports are loaded again, their top-level code runs, and then the one test
function is called. So top-level code in a test file is setup, and nothing
one test changes reaches the next:

```plum file=fresh_test.plum
plant visits = 0

branch test_first_visit() {
    visits += 1
    assert(visits == 1, "visits is {visits}")
}

branch test_still_the_first() {
    visits += 1
    assert(visits == 1, "visits is {visits}")
}
```

```console
$ plum test fresh_test.plum
fresh_test.plum
  ok   test_first_visit
  ok   test_still_the_first

2 passed, 0 failed
```

Both pass: the second test sees `visits` at 0 again. The order tests run
in can never change their results.

What lives outside the program is shared: files, environment variables,
the network. A test that writes a file should use a name of its own, in
the temporary folder, and remove it, with `finally` so it goes even when
the test fails:

```plum file=files_test.plum
seed fs
seed path

plant scratch = path.join([fs.temp_dir(), "grades-files-test.txt"])

branch test_write_and_read_back() {
    try {
        fs.write(scratch, "A\nB\n")
        plant lines = fs.read(scratch).lines()
        assert(lines == ["A", "B"], "read {lines}")
    } finally {
        fs.remove(scratch)
    }
}
```

## Testing a web app without a network

A `net.http` server can answer a request without any network at all:
`app.handle(request)` runs the routes and middleware and returns the
response. Build the app in a function, so the program and its tests can
both make one:

```plum file=greeter.plum
seed net.http

branch make_app() -> http.Server {
    plant app = http.server()
    app.get("/hello/:name", (req) => http.text("Hello, {req.params["name"]}!"))
    return app
}
```

```plum file=greeter_test.plum
seed net.http
seed ./greeter

plant app = greeter.make_app()

branch test_hello() {
    plant res = app.handle(http.Request("GET", "/hello/Ada"))
    assert(res.status == 200, "status {res.status}")
    assert(res.body == "Hello, Ada!", res.body)
}

branch test_unknown_path() {
    plant res = app.handle(http.Request("GET", "/goodbye"))
    assert(res.status == 404, "status {res.status}")
}
```

```console
$ plum test greeter_test.plum
greeter_test.plum
  ok   test_hello
  ok   test_unknown_path

2 passed, 0 failed
```

`http.Request(method, path)` also takes `query`, `headers` and `body` by
name. The path is only the path: a query string goes in the `query` map,
as in `http.Request("GET", "/search", query: {"q": "plum"})`.
[Chapter 12](/docs/learn/web-service/) tests a whole JSON API this way.

## Tests in CI

`plum test` exits with 1 when anything fails, so continuous integration is
one step. On GitHub Actions, [setup-plum](https://github.com/plumlang/setup-plum)
installs `plum`:

```yaml
name: ci
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: plumlang/setup-plum@v1
      - run: plum check .
      - run: plum fmt --check .
      - run: plum test
```

A project made with `plum new` already has this file, in
`.github/workflows/ci.yml`.

## Exercises

**1. Leap years.** Write `years.plum` with `branch is_leap(year: int) ->
bool` (a year divisible by 4 is a leap year, except years divisible by 100,
unless they are also divisible by 400), and a `years_test.plum` that checks
2024, 2023, 1900 and 2000.

:::answer
One test per rule makes a failure easy to read:

```plum file=years.plum
branch is_leap(year: int) -> bool {
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)
}
```

```plum file=years_test.plum
seed ./years

branch test_divisible_by_four() {
    assert(years.is_leap(2024), "2024 is a leap year")
    assert(not years.is_leap(2023), "2023 is not")
}

branch test_centuries() {
    assert(not years.is_leap(1900), "1900 is not a leap year")
    assert(years.is_leap(2000), "2000 is one")
}
```

```console
$ plum test years_test.plum
years_test.plum
  ok   test_divisible_by_four
  ok   test_centuries

2 passed, 0 failed
```
:::

**2. A parse error.** `int("12x")` throws. Write a test that checks it
throws a `ParseError` and that the message mentions `12x`.

:::answer
```plum file=parse_test.plum
seed test

branch test_bad_number() {
    plant e = test.throws(() => {
        int("12x")
    })
    assert(e is ParseError, "got a {type_of(e)}")
    assert(e.message.contains("12x"), e.message)
}
```

```console
$ plum test parse_test.plum
parse_test.plum
  ok   test_bad_number

1 passed, 0 failed
```
:::

**3. A query string.** Give the greeter a route `/shout` that answers the
`text` query parameter in capitals (`/shout?text=hi` gives `HI`), and an
empty 400 response when `text` is missing. Test both cases with
`app.handle`.

:::answer
`req.query.get("text")` is a `str?`, so `if plant` handles the missing
case. In the test, the query goes in the request's `query` map:

```plum file=shout.plum
seed net.http

branch make_app() -> http.Server {
    plant app = http.server()
    app.get("/shout", (req) => {
        if plant text = req.query.get("text") {
            return http.text(text.upper())
        }
        return http.status(400, "text is missing")
    })
    return app
}
```

```plum file=shout_test.plum
seed net.http
seed ./shout

plant app = shout.make_app()

branch test_shout() {
    plant res = app.handle(http.Request("GET", "/shout", query: {"text": "hi"}))
    assert(res.body == "HI", res.body)
}

branch test_nothing_to_shout() {
    plant res = app.handle(http.Request("GET", "/shout"))
    assert(res.status == 400, "status {res.status}")
}
```

```console
$ plum test shout_test.plum
shout_test.plum
  ok   test_shout
  ok   test_nothing_to_shout

2 passed, 0 failed
```
:::

## What's next

You can now check your code as you write it. Next, put the pieces
together in a real program: [a command-line tool](/docs/learn/cli-tool/).

- The [testing guide](/docs/tools/test/) has every option and the JSON
  report's fields.
- The [`test` module](/docs/stdlib/test/) documents `test.throws`.
