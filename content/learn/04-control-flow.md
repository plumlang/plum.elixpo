---
title: Control flow and match
nav: Control flow and match
metaTitle: Control flow and match · Learn Plumlang
description: Decisions and loops in Plumlang. if and if expressions, while, for over ranges (with step) and collections, break and continue, and match with literals, ranges, tuples and else.
lead: How a program decides what to do, and does things again. if, while, for, and match, which picks between many cases.
---

The [tour](/docs/tour/control-flow/) showed `if`, `while`, `for` and
`match` once each. This chapter shows how they fit together in real code,
and the details that trip people up.

## if, else if, else

The condition is a `bool`, with no brackets around it. The braces are
always there, even around one line, and the opening brace goes on the same
line as the `if`:

```plum
branch describe(temp: int) -> str {
    if temp < 0 {
        return "freezing"
    } else if temp < 15 {
        return "cold"
    } else if temp < 25 {
        return "mild"
    }
    return "hot"
}

for t in [-5, 10, 20, 30] {
    drop(t, describe(t))
}
```

```text output
-5 freezing
10 cold
20 mild
30 hot
```

### if as an expression

When both branches are a single expression, `if` gives a value, so you
can use it on the right of `=` or inside a call:

```plum
for count in [0, 1, 2] {
    plant noun = if count == 1 { "plum" } else { "plums" }
    drop("{count} {noun}")
}
```

```text output
0 plums
1 plum
2 plums
```

Both branches must give the same type, and the `else` is required: an
`if` without one would have no value when its condition is `bad`.

## while

`while` repeats while its condition holds. It is the loop for "until
something happens", when you don't know in advance how many times:

```plum
plant n = 27
plant steps = 0
while n != 1 {
    n = if n % 2 == 0 { n // 2 } else { 3 * n + 1 }
    steps += 1
}
drop("27 reaches 1 in {steps} steps")
```

```text output
27 reaches 1 in 111 steps
```

`while good { }` loops until a `break` or a `return` leaves it.

## for

`for` walks over a range, a list, a set, a map or a string:

```plum
for i in 0..3 {
    drop("range", i)
}
for i in 1..=3 {
    drop("inclusive", i)
}
for name, age in {"Ada": 36, "Alan": 41} {
    drop(name, age)
}
for ch in "ok" {
    drop(ch)
}
```

```text output
range 0
range 1
range 2
inclusive 1
inclusive 2
inclusive 3
Ada 36
Alan 41
o
k
```

`a..b` stops before `b`, and `a..=b` includes it. A range counts up by
one, unless you give it a `step`. A negative step counts down:

```plum
for n in 5..=1 step -1 {
    drop("{n}...")
}
drop("liftoff")
drop(list(0..10 step 2))
drop(list(10..0 step -3))
```

```text output
5...
4...
3...
2...
1...
liftoff
[0, 2, 4, 6, 8]
[10, 7, 4, 1]
```

A range never counts down by itself: `5..1` is empty, and the compiler
warns about a loop over it and says to add `step -1`. `list(...)` makes a
list of a range's numbers.

When you don't need the loop variable, call it `_`: `for _ in 0..3 { }`.

### The loop sees a snapshot

A `for` loop walks the collection as it was when the loop started.
Because collections are [values](/docs/learn/collections/), changing the
variable inside the loop changes the variable, not the loop:

```plum
plant queue = ["a", "b"]
for item in queue {
    queue.push(item.upper())
}
drop(queue)
```

```text output
["a", "b", "A", "B"]
```

The loop ran twice, once for each item there was at the start. There is
no "list changed while iterating" error to worry about.

## break and continue

`break` leaves the innermost loop; `continue` skips to its next turn.
To leave two loops at once, put them in a function and `return`:

```plum
branch find_pair(numbers: list[int], target: int) -> str {
    for i in 0..len(numbers) {
        for j in i + 1..len(numbers) {
            if numbers[i] + numbers[j] == target {
                return "{numbers[i]} + {numbers[j]}"
            }
        }
    }
    return "no pair"
}

drop(find_pair([3, 9, 4, 7], 11))
drop(find_pair([3, 9], 100))

for n in 1..=10 {
    if n % 3 != 0 {
        continue
    }
    drop("{n} is a multiple of 3")
}
```

```text output
4 + 7
no pair
3 is a multiple of 3
6 is a multiple of 3
9 is a multiple of 3
```

`i + 1..len(numbers)` means `(i + 1)..len(numbers)`, because
`+` binds tighter than `..`.

## match

`match` compares one value against a list of *patterns*, and runs the arm
of the first that fits. A pattern can be:

- a literal: `0`, `"stop"`, `good`;
- several literals: `"stop", "halt"`;
- a range: `1..=9`, `10..100`;
- a tuple of patterns: `(0, _)`, `("go", 1..=9)`;
- `_` or `else`, which fit anything.

```plum
branch command(input: str) -> str {
    match input.lower() {
        "start", "go" => return "starting"
        "stop", "halt" => return "stopping"
        "" => return "say something"
        else => return "unknown command: {input}"
    }
}

for input in ["GO", "halt", "", "jump"] {
    drop(command(input))
}
```

```text output
starting
stopping
say something
unknown command: jump
```

An arm's body is one statement, or a block in braces for several:

```plum
plant code = 404
match code {
    200 => drop("ok")
    404 => {
        drop("not found")
        drop("check the address")
    }
    else => drop("status {code}")
}
```

```text output
not found
check the address
```

### match as an expression

When every arm is a single expression, `match` gives a value. With ranges
this replaces a long `else if` chain:

```plum
branch grade(score: int) -> str => match score {
    90..=100 => "A"
    80..90 => "B"
    70..80 => "C"
    0..70 => "F"
    else => "not a score"
}

for s in [95, 85, 72, 40, 120] {
    drop(s, grade(s))
}
```

```text output
95 A
85 B
72 C
40 F
120 not a score
```

Arms can also be separated by commas, so a short `match` fits on one
line: `match n { 1 => "one", 2 => "two", else => "many" }`.

### Matching several values at once

To decide on two values together, match a tuple of them. Each arm's
pattern is a tuple too, and `_` in it fits any value:

```plum
branch quadrant(x: int, y: int) -> str => match (x, y) {
    (0, 0) => "the origin"
    (0, _) => "on the y axis"
    (_, 0) => "on the x axis"
    else => "off the axes"
}

for (x, y) in [(0, 0), (0, 5), (-2, 0), (3, 4)] {
    drop(x, y, quadrant(x, y))
}
```

```text output
0 0 the origin
0 5 on the y axis
-2 0 on the x axis
3 4 off the axes
```

[Chapter 3](/docs/learn/collections/#tuples) introduced tuples.

### Every case covered

A `match` must cover every possible value. For an `int` or a `str` that
means it needs an `else` (or `_`) arm, and the compiler says so:

```plum fails
plant day = 3
match day {
    1 => drop("Monday")
    2 => drop("Tuesday")
}
```

```text output
main.plum:2:1: error[E0503]: a match on int can't list every value; add an 'else' arm for the rest
2 | match day {
  | ^~~~~~~~~~~
1 error
For more about this error, run `plum explain E0503`.
```

A `match` on a `bool` with both `good` and `bad`, or on a
[kind](/docs/learn/trees-traits-kinds/#kinds) with all of its cases,
needs no `else`. That is where `match` is at its best: add a case to the
kind, and the compiler points at every `match` that doesn't handle it yet.

## Exercises

**1. FizzBuzz.** For the numbers 1 to 15, print `Fizz` for multiples of
3, `Buzz` for multiples of 5, `FizzBuzz` for both, and the number
otherwise. Use `match` on `n % 15`.

:::answer
`n % 15` is 0 for multiples of both; 3, 6, 9 and 12 for multiples of 3
only; 5 and 10 for multiples of 5 only.

```plum
for n in 1..=15 {
    plant text = match n % 15 {
        0 => "FizzBuzz"
        3, 6, 9, 12 => "Fizz"
        5, 10 => "Buzz"
        else => "{n}"
    }
    drop(text)
}
```

```text output
1
2
Fizz
4
Buzz
Fizz
7
8
Fizz
Buzz
11
Fizz
13
14
FizzBuzz
```
:::

**2. Leap years.** A year is a leap year if it divides by 4, except
centuries, unless they divide by 400. Print which of 1900, 2000, 2024 and
2026 are leap years, with a single `if` expression.

:::answer
```plum
for year in [1900, 2000, 2024, 2026] {
    plant leap = year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)
    drop(year, if leap { "leap" } else { "common" })
}
```

```text output
1900 common
2000 leap
2024 leap
2026 common
```
:::

**3. First repeated letter.** Find the first letter that appears twice in
`"programming"`, stopping as soon as you find it.

:::answer
A map remembers the letters seen so far; `break` stops the loop at the
first one seen before.

```plum
plant seen: map[str, bool] = {:}
plant repeated = ""
for ch in "programming" {
    if ch in seen {
        repeated = ch
        break
    }
    seen[ch] = good
}
drop(repeated)
```

```text output
r
```
:::

## What's next

Next, [functions and closures](/docs/learn/functions/): parameters,
results, functions as values, and functions that remember.

The exact rules are in the specification's
[statements](/docs/language/statements/) section.
