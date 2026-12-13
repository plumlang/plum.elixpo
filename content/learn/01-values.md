---
title: Values and types
nav: Values and types
metaTitle: Values and types · Learn Plumlang
description: Plumlang's basic types in depth. Integers, floats and their arithmetic, booleans, conversions, overflow, plant and root, scope, and type inference.
lead: Every value has a type, known before the program runs. This chapter covers the basic ones and the rules for mixing them.
---

The [tour](/docs/tour/values/) introduced `plant`, `root` and the basic
types. This chapter goes through the details you need when you write real
programs: how numbers behave at their edges, how one type becomes another,
and how the compiler works out the types you don't write.

## The basic types

| Type | What it holds | Examples |
|---|---|---|
| `int` | whole numbers, 64 bits, with a sign | `42`, `-7`, `1_000_000`, `0xFF` |
| `float` | numbers with a fraction, 64 bits | `3.14`, `0.5`, `1e9`, `2.5e-3` |
| `bool` | yes or no | `good`, `bad` |
| `str` | text, in UTF-8 | `"plum"` |
| `none` | the absent value | `none` |

`type_of` gives the name of a value's type, which is handy while you
learn:

```plum
drop(type_of(42), type_of(3.14), type_of(good), type_of("plum"), type_of(none))
```

```text output
int float bool str none
```

It names the type as the compiler sees it, so for a collection you get
the whole type: `type_of([1, 2])` is `list[int]`.

## Writing numbers

Integers can be written in decimal, hexadecimal (`0x`), octal (`0o`) or
binary (`0b`). An underscore may go between digits, to make long numbers
easy to read. Whichever way you write a number, it prints in decimal:

```plum
drop(1_000_000, 0xFF, 0o755, 0b1010)
drop(1e9, 2.5e-3, 6.022e23)
```

```text output
1000000 255 493 10
1000000000.0 0.0025 6.022e+23
```

A float always prints with a `.` or an exponent, so you can tell `1.0`
from `1` in the output. A float literal needs digits on both sides of the
point: write `0.5`, not `.5`, and `5.0`, not `5.`.

## Arithmetic

`+`, `-` and `*` work as you expect. Division has two operators:

- `/` always gives a `float`, even for two `int`s: `7 / 2` is `3.5`.
- `//` divides and rounds down, and gives an `int` for two `int`s.
- `%` is the remainder, with the sign of the right-hand side.
- `**` raises to a power.

```plum
drop(7 / 2, 8 / 2)
drop(7 // 2, -7 // 2)
drop(7 % 3, -7 % 3)
drop(2 ** 10, 2 ** 0.5)
```

```text output
3.5 4.0
3 -4
1 2
1024 1.4142135623730951
```

`-7 // 2` is `-4`, not `-3`: `//` rounds *down*, toward minus infinity, so
that `a == (a // b) * b + a % b` always holds.

Operators bind as in mathematics: `*` before `+`, and `**` before a
leading minus, so `-2 ** 2` is `-4`. When in doubt, add brackets.

### int and float together

There is exactly one automatic conversion: an `int` becomes a `float`
where a `float` is needed. Mixing them in arithmetic gives a `float`, and
an `int` can be stored in a `float` variable:

```plum
plant price: float = 5
plant total = price * 3
drop(price, total, type_of(total))
drop(1 + 0.5)
```

```text output
5.0 15.0 float
1.5
```

The other way is never automatic: a `float` can't go where an `int` is
needed, because that would lose the fraction without telling you. You
convert it yourself, and choose how.

### Overflow is an error

An `int` holds numbers up to about nine quintillion (`math.MAX_INT`). A
result that doesn't fit is an error, not a wrong number:

```plum fails
seed math

drop(math.MAX_INT)
drop(math.MAX_INT + 1)
```

```text output
9223372036854775807
main.plum:4: OverflowError: integer overflow: 9223372036854775807 + 1 doesn't fit in an int
  in <main>, line 4
```

Many languages quietly wrap around to a large negative number here. In
Plumlang a bad result never sneaks into the rest of your program. Dividing
an `int` by zero with `//` or `%` is an error the same way. Floats follow
the usual rules for floating point instead: `1.0 / 0.0` is `inf`.

## Converting between types

Conversions are functions named after the type you want:

| Call | Result |
|---|---|
| `int(3.9)` | `3`: the fraction is cut off, toward zero |
| `int("42")` | `42`: text read as a number |
| `float(2)` | `2.0` |
| `float("1.5")` | `1.5` |
| `str(42)` | `"42"` |

```plum
seed math

drop(int(3.9), int(-3.9))
drop(math.floor(3.9), math.ceil(3.1), math.round(3.14159, 2))
drop(int("42") + 1, float("2.5") * 2)
drop(str(7) + "7")
```

```text output
3 -3
3 4 3.14
43 5.0
77
```

`math.floor` and `math.ceil` round down and up and give an `int`;
`math.round` rounds to a number of decimal places and gives a `float`.

Reading text as a number can fail. `int("4.5")` and `int("plum")` throw a
`ParseError`. When bad text is expected, `try` turns the error into
`none`, and `??` gives a default in its place:

```plum
plant inputs = ["12", "4.5", "plum", "7"]
for text in inputs {
    plant n = try int(text) ?? 0
    drop(text, "->", n)
}
```

```text output
12 -> 12
4.5 -> 0
plum -> 0
7 -> 7
```

Chapter 7, [optionals and errors](/docs/learn/optionals-and-errors/),
explains `try` and `??` properly.

## Booleans and conditions

A `bool` is `good` or `bad`. Comparisons give one, and `and`, `or` and
`not` combine them. `and` and `or` stop as soon as the answer is known,
so the right-hand side may not run at all:

```plum
plant items = 0
plant ok = items > 0 and 10 // items > 2
drop(ok, not ok, 3 > 2 or 1 // 0 == 0)
```

```text output
bad good good
```

`10 // items` never runs, because `items > 0` is already `bad`. That is
what saves the program from dividing by zero.

Conditions must be a `bool`. There is no "truthiness": `0`, `""` and an
empty list are not false, and `if count {` is a compile error. Write the
comparison you mean, such as `if count > 0 {` or `if len(name) > 0 {`.

Comparisons don't chain either. `1 < x < 10` is an error; write
`1 < x and x < 10`, or use a range: `x in 1..10`.

## plant and root

`plant` declares a variable, which can change. `root` declares a
constant, which can't. Constants are written in capitals by convention:

```plum
root SEATS = 40
plant booked = 0

booked += 15
booked += 12
drop("{booked} of {SEATS} seats booked, {SEATS - booked} left")
```

```text output
27 of 40 seats booked, 13 left
```

Assigning to a `root` is a compile error, so a value that should never
change can't change by accident. Use `root` for anything fixed: limits,
names, settings.

A variable's type is fixed when it is declared. `plant count = 0` makes an
`int` variable for good: assigning `"zero"` to it later is a compile
error.

## Writing types, and leaving them out

The compiler works out the type of most variables from their first value,
so you rarely write it. Write it when:

- the value doesn't say enough: an empty list (`plant names: list[str] =
  []`), or `none` (`plant nickname: str? = none`);
- you want another type than the value's: `plant total: float = 0`.

Function parameters and results always have their types written; you'll
see why in [chapter 5](/docs/learn/functions/).

## Scope

A variable exists from its declaration to the end of the block `{ }` that
holds it. An inner block may declare a name that hides an outer one, but
declaring the same name twice in one block is an error:

```plum
plant label = "outer"
for i in 0..2 {
    plant label = "inner {i}"
    drop(label)
}
drop(label)
```

```text output
inner 0
inner 1
outer
```

Hiding a name like this is legal, but it makes code harder to follow; a
different name is usually clearer.

## Exercises

**1. Celsius to Fahrenheit.** Print the Fahrenheit value of 0, 37 and 100
degrees Celsius, using `f = c * 9 / 5 + 32`. Should the result be an
`int` or a `float`?

:::answer
`/` always gives a `float`, so the result is a `float` even though every
input is an `int`. That is what you want here: 37 °C is not a whole
number of degrees Fahrenheit.

```plum
for c in [0, 37, 100] {
    plant f = c * 9 / 5 + 32
    drop("{c} C is {f} F")
}
```

```text output
0 C is 32.0 F
37 C is 98.6 F
100 C is 212.0 F
```
:::

**2. Sum of digits.** Add up the digits of `9045` using `%` and `//` in a
`while` loop, without turning the number into text.

:::answer
`n % 10` is the last digit, and `n // 10` drops it.

```plum
plant n = 9045
plant sum = 0
while n > 0 {
    sum += n % 10
    n = n // 10
}
drop(sum)
```

```text output
18
```
:::

**3. Too big.** What happens when this runs? Change it so that it prints
the largest power of 2 that fits in an `int`.

```plum nocheck
plant p = 1
while good {
    p *= 2
}
```

:::answer
The loop doubles `p` until it no longer fits, and then the program stops
with an `OverflowError`. To stop before that, check that doubling still
fits: `p` can double while it is at most `math.MAX_INT // 2`.

```plum
seed math

plant p = 1
while p <= math.MAX_INT // 2 {
    p *= 2
}
drop(p)
```

```text output
4611686018427387904
```
:::

## What's next

Text has a chapter of its own: [strings and formatting](/docs/learn/strings/)
covers interpolation, format specifiers and the methods of `str`.

The exact rules for this chapter are in the specification's
[types](/docs/language/types/) and
[expressions](/docs/language/variables-and-expressions/) sections, and the
[`math`](/docs/stdlib/math/) module lists every function on numbers.
