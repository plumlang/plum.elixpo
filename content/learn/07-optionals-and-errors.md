---
title: Optionals and errors
nav: Optionals and errors
metaTitle: Optionals and errors · Learn Plumlang
description: Missing values and failures in Plumlang. Optional types with ??, ?. and if plant, try as an expression, throw, catch, finally, and your own errors.
lead: Two tools for things that can go wrong. An optional says a value may be missing; an error says something failed.
---

Programs meet two kinds of trouble. Sometimes a value just isn't there:
a user with no email address, a key that isn't in a map. Sometimes an
operation fails: a file can't be read, text isn't a number. Plumlang has
a tool for each. **Optional types** handle the first, and the compiler
makes sure you deal with them. **Errors** handle the second: they are
thrown, and caught where you can do something about them.

## Optional types

A type that ends with `?` may hold `none`. Every other type never does.
A `str` always holds a string, so code that takes a `str` never has to
check.

```plum
tree User {
    name: str
    email: str? = none
}

plant ada = User("Ada", email: "ada@example.com")
plant alan = User("Alan")

drop(ada.email, alan.email)
```

```text output
ada@example.com none
```

The compiler won't let you use a `str?` as if it were a `str`. Calling a
method on it, or adding to an `int?`, is a compile error, and the message
says what to do instead:

```plum nocheck
plant email: str? = none
drop(email.upper())
```

```text
main.plum:2:6: error[E0408]: 'email' may be none; write '?.upper' to skip it when it is none, or check it first with 'if plant'
2 | drop(email.upper())
  |      ^~~~~
1 error
```

There are three ways to get the value out.

### A default: `??`

`a ?? b` is `a` when it holds a value, and `b` when it is `none`. The
result is no longer optional:

```plum
plant ages = {"ada": 36, "alan": 41}

plant bob = ages.get("bob") ?? 0
drop(bob + 1)
drop(ages.get("ada") ?? 0, ages.get("grace") ?? -1)
```

```text output
1
36 -1
```

### A none-safe call: `?.`

`a?.method()` calls the method when `a` holds a value and gives `none`
when it doesn't. The result is optional too, so calls chain, and a `??`
at the end gives the default:

```plum
tree User {
    name: str
    email: str? = none
}

branch find(id: int) -> User? {
    if id == 1 {
        return User("Ada", email: "ada@example.com")
    }
    return none
}

drop(find(1)?.email?.upper())
drop(find(2)?.email?.upper())
drop(find(2)?.name ?? "nobody")
```

```text output
ADA@EXAMPLE.COM
none
nobody
```

`?.` works for fields as well as methods: `find(2)?.name` is a `str?`.

### Unwrapping: `if plant`

`if plant name = value { ... }` runs the block only when the value is
there, and inside the block `name` has the plain type. An `else` runs
when it is `none`:

```plum
branch describe(ages: map[str, int], who: str) -> str {
    if plant age = ages.get(who) {
        return "{who} is {age}"         # age is an int here
    } else {
        return "no age for {who}"
    }
}

plant ages = {"ada": 36}
drop(describe(ages, "ada"))
drop(describe(ages, "bob"))
```

```text output
ada is 36
no age for bob
```

Comparing with `none` (`if age != none`) tells you whether the value is
there, but doesn't change its type: inside that block `age` is still an
`int?`. Use `if plant` when you want to use the value.

### Returning an optional

A function that may have no answer says so in its result type. Finding
something is the usual case:

```plum
branch first_word_starting(words: list[str], letter: str) -> str? {
    for w in words {
        if w.starts_with(letter) {
            return w
        }
    }
    return none
}

plant words = ["plum", "pear", "fig"]
drop(first_word_starting(words, "p") ?? "-")
drop(first_word_starting(words, "z") ?? "-")
```

```text output
plum
-
```

Many standard functions work this way: `map.get`, `str.find`,
`list.find`, `os.env`, `io.read_line` and the `Json` getters all give
optionals.

## Errors

An error is an object that is *thrown*. It stops what is running and
travels back up through the calls until a `try` catches it. If nothing
does, the program stops, prints the error and the calls that led to it,
and exits with code 1:

```plum fails
tree Overdrawn : Error {
    short_by: float
}

branch withdraw(balance: float, amount: float) -> float {
    if amount > balance {
        throw Overdrawn("not enough money", amount - balance)
    }
    return balance - amount
}

branch pay(balance: float) -> float {
    return withdraw(balance, 50.0)
}

drop("paying")
drop(pay(20.0))
drop("never printed")
```

```text output
paying
main.plum:7: Overdrawn: not enough money
  in withdraw, line 7
  in pay, line 13
  in <main>, line 17
```

The first line names the file and line where the error was thrown, the
error's tree and its message. The lines after it are the *stack trace*:
the function that threw, the one that called it, and so on out to the
program's own code, `<main>`.

### Errors the language throws

Some operations can fail however carefully the program is written, so
they throw. These are the ones you will meet most:

```plum
seed math

plant checks: list[() -> none] = [
    () => drop(math.MAX_INT + 1),
    () => drop(7 // 0),
    () => drop({"a": 1}["b"]),
    () => drop(int("4.5")),
    () => drop(byte(300)),
    () => drop([1, 2, 3][3]),
    () => assert(1 > 2, "one is not more than two"),
]

for check in checks {
    try {
        check()
    } catch e {
        drop("{type_of(e)}: {e.message}")
    }
}
```

```text output
OverflowError: integer overflow: 9223372036854775807 + 1 doesn't fit in an int
ZeroDivisionError: division by zero: 7 // 0
KeyError: the key "b" is not in the map; use .get(key) for a value that may be missing
ParseError: int("4.5"): not a whole number
ValueError: byte(300) is out of range; a byte is 0 to 255
IndexError: index 3 is out of range: the list has 3 items (0 to 2)
AssertError: assertion failed: one is not more than two
```

The standard library adds `IOError` (a file that can't be read or
written) and `NetError` (a connection that fails). Each module's page
lists what it throws. All of them extend `Error`, which has one field,
`message`.

### try, catch and finally

`catch e: SomeError` catches that error tree and every tree that extends
it. The catches are tried in order, so put the specific ones first and a
plain `catch e`, which takes anything, last:

```plum
branch parse_setting(line: str) -> int {
    plant parts = line.split("=")
    if len(parts) != 2 {
        throw ValueError("expected name = value, got '{line}'")
    }
    return int(parts[1].trim())
}

for line in ["port = 8080", "oops", "size = big"] {
    try {
        drop(parse_setting(line))
    } catch e: ParseError {
        drop("not a number: {e.message}")
    } catch e {
        drop("skipped: {e.message}")
    }
}
```

```text output
8080
skipped: expected name = value, got 'oops'
not a number: int("big"): not a whole number
```

`finally` runs however the `try` ends: normally, through a `catch`, with
an error that carries on, or by `return`. It is the place for clean-up
that must always happen:

```plum
branch load() -> int {
    try {
        drop("opening")
        return [1, 2][5]
    } finally {
        drop("closing")
    }
}

try {
    drop(load())
} catch e: IndexError {
    drop("caught:", e.message)
}
```

```text output
opening
closing
caught: index 5 is out of range: the list has 2 items (0 to 1)
```

### Rethrowing

Sometimes a function wants to notice an error without handling it: log
it, then let it carry on. `throw e` inside a `catch` does that, and the
error keeps the place it was first thrown, so the stack trace still
points at the real problem:

```plum
branch save(text: str) {
    throw ValueError("disk full")
}

try {
    try {
        save("notes")
    } catch e {
        drop("save failed, passing it on")
        throw e
    }
} catch e: ValueError {
    drop("outer: {e.message}")
}
```

```text output
save failed, passing it on
outer: disk full
```

## try as an expression

Often you only want a value or nothing. `try expression` gives the
expression's value, or `none` if it throws. Its type is optional, so it
pairs with `??` and `if plant`:

```plum
plant inputs = ["42", "seven", "-3"]
for text in inputs {
    plant n = try int(text) ?? 0
    drop("{text} -> {n}")
}

if plant n = try int("12") {
    drop("twice is", n * 2)
}
drop(try [1, 2][5])
```

```text output
42 -> 42
seven -> 0
-3 -> -3
twice is 24
none
```

`try` binds tighter than `??`: `try int(text) ?? 0` means
`(try int(text)) ?? 0`, a number or the default.

`try` as an expression swallows every error, whatever its tree. Use it
where any failure means the same thing ("not a number", "no such
entry"), and a full `try`/`catch` where different failures need
different handling.

### throw in an expression

`throw` can also stand where a value is expected. It never gives one, so
it fits anywhere: after `??`, as a branch of an `if` or an arm of a
`match`. With `try` and `??`, that makes "the value, or else an error"
one line each:

```plum
branch port_of(settings: map[str, str]) -> int {
    plant text = settings.get("port") ?? throw ValueError("no port given")
    plant port = try int(text) ?? throw ValueError("not a number: {text}")
    return if port >= 1 and port <= 65535 { port } else { throw ValueError("not a port: {port}") }
}

for settings in [{"port": "8080"}, {"host": "plum"}, {"port": "eighty"}, {"port": "99999"}] {
    try {
        drop(port_of(settings))
    } catch e: ValueError {
        drop("bad settings: {e.message}")
    }
}
```

```text output
8080
bad settings: no port given
bad settings: not a number: eighty
bad settings: not a port: 99999
```

`exit(code)` works the same way: `os.env("KEY") ?? exit(2)` ends the
program when the variable isn't set.

## Errors of your own

An error is a tree that extends `Error`. Its first field is always the
`message`; your own fields come after it. Trees of errors can extend each
other, and `catch` follows the family:

```plum
tree ConfigError : Error {
    line: int
}

tree MissingKey : ConfigError {
    key: str
}

branch check(settings: map[str, str]) {
    if not ("host" in settings) {
        throw MissingKey("no host given", 3, "host")
    }
}

try {
    check({"port": "80"})
} catch e: ConfigError {
    drop("line {e.line}: {e.message} ({type_of(e)})")
    if e is MissingKey {
        drop("add a line for it")
    }
}
```

```text output
line 3: no host given (MissingKey)
add a line for it
```

One `catch e: ConfigError` handles every kind of configuration problem,
and `e is MissingKey` asks which one it was. Inside that `catch`, `e` is
a `ConfigError`, so its `line` is there, but `key` (a field of
`MissingKey` only) is not.

## Optional or error?

Both say "this may not work". A rule of thumb:

- **An optional** when having no answer is normal and the caller should
  decide right away: looking something up, finding the first match,
  reading an environment variable that may not be set.
- **An error** when something went wrong that the code right there can't
  fix: a file that won't open, a broken config, bad input deep inside a
  parser. The error carries a message and can travel through many calls
  to the place that knows what to do.

The two meet at `try`: `try` as an expression turns an error into an
optional when you only care whether it worked.

## Exercises

**1. Safe division.** Write `branch divide(a: int, b: int) -> int?` that
gives `none` when `b` is `0` instead of throwing, and print
`divide(7, 2)` and `divide(1, 0) ?? -1`.

:::answer
Check the divisor first, so `//` never sees a zero:

```plum
branch divide(a: int, b: int) -> int? {
    if b == 0 {
        return none
    }
    return a // b
}

drop(divide(7, 2))
drop(divide(1, 0) ?? -1)
```

```text output
3
-1
```
:::

**2. Sum the numbers.** Given `["3", "x", "4", "", "10"]`, add up the
items that are whole numbers and count the ones that aren't, using `try`
as an expression and `if plant`.

:::answer
`try int(text)` is an `int?`; `if plant` takes the number out when it is
there:

```plum
plant items = ["3", "x", "4", "", "10"]
plant total = 0
plant skipped = 0
for text in items {
    if plant n = try int(text) {
        total += n
    } else {
        skipped += 1
    }
}
drop("total {total}, skipped {skipped}")
```

```text output
total 17, skipped 2
```
:::

**3. A validation error.** Make a tree `InvalidAge : Error` with a field
`age: int`, and a function `check_age(age: int)` that throws it for ages
below 0 or above 150. Call it with `30`, `-4` and `200`, and print a line
for each failure that shows the age.

:::answer
The message comes first, then the tree's own fields:

```plum
tree InvalidAge : Error {
    age: int
}

branch check_age(age: int) {
    if age < 0 or age > 150 {
        throw InvalidAge("age out of range", age)
    }
}

for age in [30, -4, 200] {
    try {
        check_age(age)
        drop("{age} is fine")
    } catch e: InvalidAge {
        drop("{e.message}: {e.age}")
    }
}
```

```text output
30 is fine
age out of range: -4
age out of range: 200
```
:::

**4. Always tidy up.** What does this print, and why?

```plum
branch work(n: int) -> str {
    try {
        if n > 1 {
            throw ValueError("too big")
        }
        return "done {n}"
    } finally {
        drop("tidy {n}")
    }
}

for n in [1, 2] {
    drop(try work(n) ?? "failed")
}
```

```text output
tidy 1
done 1
tidy 2
failed
```

:::answer
`finally` runs before `work` hands anything back, both when it returns
(`n` is 1) and when the error leaves it (`n` is 2). So `tidy` is printed
first each time. Then the caller's `try` expression gives the result, or
`none` for the error, which `??` turns into `"failed"`.
:::

## What's next

Programs grow beyond one file. The next chapter,
[modules and packages](/docs/learn/modules-and-packages/), splits code
into files, makes a project with `plum new`, and uses packages from
Orchard.

The exact rules are in the specification's
[Errors](/docs/language/errors/) section, and the
[error codes](/docs/errors/) page explains every compile error, like
`E0408` above.
