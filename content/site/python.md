---
title: Plumlang for Python developers
nav: For Python developers
metaTitle: Plumlang for Python developers
description: Plumlang side by side with Python. The same ideas in both languages, the differences that catch Python programmers out, and a table of common functions.
lead: What you know from Python, written in Plumlang, and the few things that work differently.
---

If you know Python, most of Plumlang will feel familiar. There is no
`main` function, blocks read top to bottom, strings have methods, lists
and maps look the same, and the standard library covers files, JSON, CSV
and HTTP.

The big differences:

- **Types are checked before the program runs.** You write types on
  function parameters and fields; the rest is inferred. A wrong type is an
  error with a line number, not a crash halfway through.
- **Braces, not indentation.** Blocks are `{ }`. Indentation is for people
  (and `plum fmt`).
- **The keywords keep a garden theme**: `plant` a variable, `root` a
  constant, `branch` a function, `tree` a class, `seed` an import, `drop`
  to print, `good` and `bad` for true and false.
- **Lists and maps are values.** Assigning one copies it. Objects of your
  own classes (trees) are shared, as in Python.

This page puts the two languages side by side. The Plumlang examples all
run as shown; their output is under them. For the whole language, start
with the [tour](/docs/tour/) or the [guide](/docs/learn/).

## Printing

```python
print("Hello, world!")
print("The answer is", 42)
```

```plum
drop("Hello, world!")
drop("The answer is", 42)
```

```text output
Hello, world!
The answer is 42
```

`drop` works like `print`: any number of values, separated by spaces, then
a new line. To print without the new line, use `io.write` from the `io`
module.

## Variables and constants

```python
count = 3
count += 1
MAX_USERS = 100          # a constant by convention only
```

```plum
plant count = 3
count += 1
root MAX_USERS = 100     # a real constant: assigning to it is an error
drop(count, MAX_USERS)
```

```text output
4 100
```

A variable is declared once with `plant`, then assigned with `=`. Using a
name that was never declared is a compile error, so a typo can't quietly
make a new variable. There is no `++`; write `+= 1`.

## Types

```python
def area(width: float, height: float) -> float:
    return width * height

name: str | None = None
```

```plum
branch area(width: float, height: float) -> float {
    return width * height
}

plant name: str? = none
drop(area(2, 3.5), name ?? "no name")
```

```text output
7.0 no name
```

In Python, type hints are optional and nothing checks them when the
program runs. In Plumlang they are part of the language: parameter types
and result types are always written, and `plum check` (or `plum run`)
refuses a program whose types don't fit. Local variables don't need
types; they come from the value. An `int` turns into a `float` where a
`float` is expected, as `2` does above, and that is the only conversion
that happens on its own.

## f-strings

Every Plumlang string is an f-string: `{expression}` inside double quotes
is replaced by its value. The format specs are close to Python's.

```python
name = "Ada"
price = 3.14159
print(f"Hello, {name}! {price:.2f} [{name:>6}] [{name:<6}] {255:x}")
print(f"{{braces}}")
```

```plum
plant name = "Ada"
plant price = 3.14159
drop("Hello, {name}! {price:.2} [{name:>6}] [{name:<6}] {255:x}")
drop("\{braces\}")
```

```text output
Hello, Ada! 3.14 [   Ada] [Ada   ] ff
{braces}
```

- `.2` gives two digits after the point (no `f` needed); `>6`, `<6` and
  `^6` align in 6 columns; `x` and `b` give hexadecimal and binary.
- A literal brace is `\{` and `\}`, not `{{` and `}}`.
- A width can come from a variable, in braces, as in Python:
  `{name:<{width}}`.
- There are no single-quoted strings. Multi-line strings use `"""`.
- Raw strings are `r"..."`, as in Python, for regular expressions and
  Windows paths: no escapes and no interpolation.
- There is no `,` format for thousands separators.

## if, elif, else

```python
score = 85
if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
else:
    grade = "C"
label = "pass" if score >= 50 else "fail"
```

```plum
plant score = 85
plant grade = "C"
if score >= 90 {
    grade = "A"
} else if score >= 80 {
    grade = "B"
}
plant label = if score >= 50 { "pass" } else { "fail" }
drop(grade, label)
```

```text output
B pass
```

`elif` is `else if`. The conditional expression is an `if` with braces,
read in the same order as the statement. `and`, `or` and `not` are the
same words as in Python.

## Loops

```python
for i in range(3):
    print(i)

for i, fruit in enumerate(["plum", "fig"]):
    print(i, fruit)

ages = {"ada": 36, "alan": 41}
for name, age in ages.items():
    print(name, age)

n = 10
while n > 0:
    n -= 4
```

```plum
for i in 0..3 {
    drop(i)
}

for i, fruit in ["plum", "fig"].enumerate() {
    drop(i, fruit)
}

plant ages = {"ada": 36, "alan": 41}
for name, age in ages {
    drop(name, age)
}

plant n = 10
while n > 0 {
    n -= 4
}
drop(n)
```

```text output
0
1
2
0 plum
1 fig
ada 36
alan 41
-2
```

`range(a, b)` is `a..b`, and `a..=b` includes `b`. `range(a, b, s)` is
`a..b step s`, so `range(10, 0, -1)` is `10..0 step -1`. A range is
written where it is used, in a `for`, a slice or after `in`; it is not a
value you can store, but `list(a..b)` makes a list of its numbers. Looping over a map gives the key and the value, like
`.items()`. `break` and `continue` work as in Python; there is no `else`
on loops.

## Functions

```python
def greet(name: str, greeting: str = "Hello", punct: str = "!") -> str:
    return f"{greeting}, {name}{punct}"

print(greet("Ada"))
print(greet("Ada", punct="?"))
```

```plum
branch greet(name: str, greeting: str = "Hello", punct: str = "!") -> str {
    return "{greeting}, {name}{punct}"
}

drop(greet("Ada"))
drop(greet("Ada", punct: "?"))
```

```text output
Hello, Ada!
Hello, Ada?
```

Named arguments use `:` instead of `=`. A function that returns nothing
leaves out the `->` part. A function whose body is one expression can be
written `branch square(x: int) -> int => x * x`. There are no `*args` or
`**kwargs`.

## Lambdas and closures

```python
double = lambda x: x * 2

def make_counter():
    count = 0
    def next():
        nonlocal count
        count += 1
        return count
    return next
```

```plum
plant double = (x: int) => x * 2

branch make_counter() -> () -> int {
    plant count = 0
    return () => {
        count += 1
        return count
    }
}

plant next = make_counter()
next()
drop(double(21), next())
```

```text output
42 2
```

A Plumlang lambda can have a whole block of statements, not just one
expression. It sees the variables around it without `nonlocal`. The type
of a function is written like `(int) -> int`; `() -> int` above is a
function that takes nothing and gives an `int`.

## Lists

```python
nums = [5, 3, 8, 1]
nums.append(2)
print(nums[0], nums[1:3], len(nums), 8 in nums)
print(sorted(nums), sorted(nums, key=lambda n: -n))
odd_squares = [n * n for n in nums if n % 2 == 1]
total = sum(nums)
```

```plum
plant nums = [5, 3, 8, 1]
nums.push(2)
drop(nums[0], nums[1..3], len(nums), 8 in nums)
drop(nums.sorted(), nums.sorted_by((n) => -n))
plant odd_squares = nums.filter((n) => n % 2 == 1).map((n) => n * n)
plant total = nums.sum()
drop(odd_squares, total)
```

```text output
5 [3, 8] 5 good
[1, 2, 3, 5, 8] [8, 5, 3, 2, 1]
[25, 9, 1] 19
```

- `append` is `push`; `nums[1:3]` is `nums[1..3]`.
- There are no list comprehensions. `filter` then `map` does the same,
  or a `for` loop that pushes onto a new list.
- `sum(xs)`, `min(xs)` and `max(xs)` are methods: `xs.sum()`,
  `xs.min()`, `xs.max()`. `min` and `max` give an optional, `none` for an
  empty list, where Python raises an error.
- A list holds one type. `[1, "a"]` is a compile error.

## Dictionaries and sets

```python
counts = {}
for word in "a b a c a".split():
    counts[word] = counts.get(word, 0) + 1
print(counts, list(counts.keys()), "a" in counts)

seen = {1, 2}
seen.add(3)
```

```plum
plant counts: map[str, int] = {:}
for word in "a b a c a".split() {
    counts[word] = (counts.get(word) ?? 0) + 1
}
drop(counts, counts.keys(), "a" in counts)

plant seen = set([1, 2])
seen.add(3)
drop(seen, 2 in seen)
```

```text output
{"a": 3, "b": 1, "c": 1} ["a", "b", "c"] good
set([1, 2, 3]) good
```

A dict is a `map`. The empty map is `{:}`, and since it holds nothing, its
type is written: `map[str, int]`. `get` takes no default; it gives `none`
when the key is missing, and `??` supplies the default. Maps keep the
order keys were added in, as Python's dicts do. A set is `set([...])`;
`{1, 2}` would be read as a map.

## None and optional values

```python
def find_user(user_id: int) -> str | None:
    return "ada" if user_id == 1 else None

who = find_user(2)
print(who if who is not None else "nobody")
name = find_user(1)
if name is not None:
    print(name.upper())
```

```plum
branch find_user(id: int) -> str? => if id == 1 { "ada" } else { none }

plant who = find_user(2)
drop(who ?? "nobody")
if plant name = find_user(1) {
    drop(name.upper())
}
drop(find_user(3)?.upper())
```

```text output
nobody
ADA
none
```

Only a type ending in `?` can hold `none`, so a plain `str` is never
missing. The compiler won't let you use a `str?` as a `str` until you've
dealt with the `none`:

- `x ?? default` gives the default when `x` is `none`.
- `if plant name = x { ... }` runs the block only when `x` has a value,
  and inside it `name` is a plain `str`.
- `x?.upper()` calls the method only when `x` has a value, and gives
  `none` otherwise.

## Exceptions

```python
class InsufficientFunds(Exception):
    def __init__(self, message, needed):
        super().__init__(message)
        self.needed = needed

def withdraw(balance, amount):
    if amount > balance:
        raise InsufficientFunds("not enough money", amount - balance)
    return balance - amount

try:
    withdraw(10.0, 25.0)
except InsufficientFunds as e:
    print(f"short by {e.needed}: {e}")
except Exception as e:
    print("something else:", e)
finally:
    print("done")
```

```plum
tree InsufficientFunds : Error {
    needed: float
}

branch withdraw(balance: float, amount: float) -> float {
    if amount > balance {
        throw InsufficientFunds("not enough money", amount - balance)
    }
    return balance - amount
}

try {
    withdraw(10.0, 25.0)
} catch e: InsufficientFunds {
    drop("short by {e.needed}: {e.message}")
} catch e {
    drop("something else: {e.message}")
} finally {
    drop("done")
}

plant port = try int("80x") ?? 8080
drop(port)
```

```text output
short by 15.0: not enough money
done
8080
```

`raise` is `throw`, `except X as e` is `catch e: X`, and a plain
`catch e` catches everything. An error is a tree that extends `Error`;
its first field is the `message`, then come its own fields. `try` in
front of an expression turns an error into `none`, which with `??` is a
one-line `try`/`except` with a default.

The built-in errors are named like Python's: `ValueError`, `KeyError`,
`IndexError`, `ZeroDivisionError`, `OverflowError`, `ParseError` (what
`int("abc")` throws, where Python raises `ValueError`), `IOError` and
`NetError`.

## Classes

```python
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __str__(self):
        return f"Point({self.x}, {self.y})"

    def __eq__(self, other):
        return self.x == other.x and self.y == other.y

    def __add__(self, other):
        return Point(self.x + other.x, self.y + other.y)
```

```plum
tree Point {
    x: int
    y: int

    branch to_str() -> str => "Point({self.x}, {self.y})"
    branch equals(other: Point) -> bool => self.x == other.x and self.y == other.y
    branch plus(other: Point) -> Point => Point(self.x + other.x, self.y + other.y)
}

plant a = Point(1, 2)
plant b = Point(x: 1, y: 2)
drop(a, a == b, a + b)
```

```text output
Point(1, 2) good Point(2, 4)
```

A tree lists its fields with their types, and calling the tree's name
fills them in order, like a `dataclass`. You don't write `self` as a
parameter, but you do write it to reach a field: `self.x`. The special
methods have plain names:

| Python | Plumlang |
|---|---|
| `__init__` | the fields, or `branch init(...)` for a constructor that works differently |
| `__str__`, `__repr__` | `to_str() -> str` |
| `__eq__` | `equals(other: T) -> bool` |
| `__lt__` and friends | `compare(other: T) -> int`: negative, zero or positive; then `<`, `sorted()` work |
| `__add__`, `__sub__`, `__mul__`, `__truediv__`, `__neg__` | `plus`, `minus`, `times`, `divided_by`, `negate` |
| `class Dog(Animal)` | `tree Dog : Animal`, one parent only |
| `super().speak()` | `super.speak()` |
| `_private` (by convention) | `_private` (enforced: other modules can't use it) |

Without `to_str`, an object prints as `<Point>`; without `equals`, `==`
asks whether two names hold the same object, like Python's `is`.

A constructor that does more than fill fields:

```plum
tree Temperature {
    celsius: float

    branch init(fahrenheit: float) {
        self.celsius = (fahrenheit - 32.0) * 5.0 / 9.0
    }
}

drop(Temperature(212.0).celsius)
```

```text output
100.0
```

## Protocols and abstract classes: traits

```python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

    def describe(self) -> str:
        return f"a shape with area {self.area():.1f}"
```

```plum
trait Shape {
    branch area() -> float
    branch describe() -> str => "a shape with area {self.area():.1}"
}

tree Square : Shape {
    side: float
    branch area() -> float => self.side ** 2
}

tree Circle : Shape {
    r: float
    branch area() -> float => 3.14159 * self.r ** 2
}

plant shapes: list[Shape] = [Square(2.0), Circle(1.0)]
for s in shapes {
    drop(s.describe())
}
```

```text output
a shape with area 4.0
a shape with area 3.1
```

A trait lists the methods a tree promises to have, and may give some of
them a body. A tree that leaves one out is a compile error, found before
the program runs rather than when the object is made. `x is Shape` asks
whether an object has the trait, like `isinstance`.

## Enums: kinds

```python
from enum import Enum
from dataclasses import dataclass

class Color(Enum):
    RED = 1
    GREEN = 2

@dataclass
class Ok:
    value: int

@dataclass
class Failed:
    reason: str

def show(r: Ok | Failed) -> str:
    match r:
        case Ok(value=v): return f"ok: {v}"
        case Failed(reason=why): return f"failed: {why}"
```

```plum
kind Color { Red, Green, Blue }

kind Outcome {
    Ok(value: int)
    Failed(reason: str)
}

branch show(r: Outcome) -> str => match r {
    Ok(v) => "ok: {v}"
    Failed(why) => "failed: {why}"
}

drop(Color.Red, show(Outcome.Ok(3)), show(Outcome.Failed("boom")))
```

```text output
Color.Red ok: 3 failed: boom
```

A `kind` is a fixed set of cases, and each case can carry values. A
`match` on a kind must cover every case (or end with `else`), so adding a
case shows you every `match` that needs it.

## Imports and packages

```python
import math
from math import sqrt, pi
import json as j
from . import shapes          # shapes.py next to this file
```

```plum nocheck
seed math
seed math { sqrt, PI }
seed json as j
seed ./shapes                 # shapes.plum next to this file
```

Standard modules are imported by name; your own files by a path starting
with `./`. Imports go at the top. Built-ins like `drop`, `len`, `int`,
`str` and `ask` need no import.

Where Python has `pip` and `pyproject.toml`, Plumlang has the `plum`
command and `plum.toml`, with packages from Orchard, Plumlang's registry:

```console norun
$ plum new weather
$ cd weather
$ plum add colors
$ plum run .
$ plum test
```

```toml
[package]
name = "weather"
version = "0.1.0"
entry = "src/main.plum"

[dependencies]
colors = "^1.0"
```

`plum add` writes the dependency and a lock file, `plum.lock`. There is
no virtual environment to make: packages are installed per project. See
[Orchard packages](/docs/tools/orchard/).

## Tests: pytest and plum test

```python
# test_shapes.py
def test_area():
    assert area(2, 3) == 6, "2 by 3"
```

```plum file=shapes.plum
branch area(w: int, h: int) -> int => w * h
```

```plum file=shapes_test.plum
seed ./shapes

branch test_area() {
    assert(shapes.area(2, 3) == 6, "2 by 3")
}
```

```console
$ plum test
shapes_test.plum
  ok   test_area

1 passed, 0 failed
```

As with pytest, a test is a function whose name starts with `test_`, in a
file whose name ends in `_test.plum` (the other way round from pytest's
`test_*.py`). `assert` is a function: `assert(condition, message)`. For
`pytest.raises`, use `test.throws` from the `test` module. See
[testing](/docs/tools/test/).

## asyncio and threads: tasks

```python
import asyncio

async def fetch(n):
    await asyncio.sleep(0.01)
    return n * 10

async def main():
    print(await asyncio.gather(fetch(1), fetch(2), fetch(3)))

asyncio.run(main())
```

```plum
seed time

branch fetch(n: int) -> int {
    time.sleep(0.01)
    return n * 10
}

plant jobs = [spawn fetch(1), spawn fetch(2), spawn fetch(3)]
plant results: list[int] = []
for job in jobs {
    results.push(job.wait())
}
drop(results)
```

```text output
[10, 20, 30]
```

`spawn` runs a call as a task, and `wait()` gives its result. There is no
`async` or `await`, and no second version of each library: a call that
waits, like `time.sleep` or an HTTP request, pauses only its own task
while the others run. Tasks don't share variables; they pass values
through a `Channel`, like a `queue.Queue`. See
[tasks](/docs/stdlib/task-methods/).

## Files, JSON, arguments and the environment

There is no `with` statement and no file object to close: `fs.read`
gives a whole file as a string, and `fs.write` writes one.

```python
import json, os, sys

with open("notes.txt", "w") as f:
    f.write("one\ntwo\n")
with open("notes.txt") as f:
    for line in f.read().splitlines():
        print(line)

data = json.load(open("person.json"))
print(data["name"], len(data["langs"]), data.get("age", 0))
print(json.dumps({"ok": True, "n": 3}))
print(sys.argv[1:], os.environ.get("NOPE", "unset"))
```

With `person.json` holding:

```text file=person.json
{"name": "Ada", "langs": ["plum", "python"]}
```

```plum
seed fs
seed json
seed os

fs.write("notes.txt", "one\ntwo\n")
for line in fs.read("notes.txt").lines() {
    drop(line)
}
fs.remove("notes.txt")

plant data = json.parse(fs.read("person.json"))
drop(data.get("name").str() ?? "", data.get("langs").len(), data.get("age").int() ?? 0)

plant reply: Json = {"ok": good, "n": 3}
drop(json.stringify(reply))
drop(os.args(), os.env("NOPE") ?? "unset")
```

```text output
one
two
Ada 2 0
{"ok":true,"n":3}
[] unset
```

Parsed JSON is a `Json` value. Its methods give `none` or `null` instead
of failing, so `.get("a").get("b").int() ?? 0` is safe however deep it
goes. `os.args()` is `sys.argv[1:]`: the arguments after the program's
file. The [cookbook](/docs/cookbook/) has more: CSV, directories, HTTP,
timing.

## Differences that bite

### No truthiness

Python treats `0`, `""`, `[]` and `None` as false. Plumlang has no
truthiness: a condition must be a `bool`.

```plum nocheck
plant items: list[int] = []
if items {
    drop("some")
}
```

```text
error[E0404]: the condition of 'if' must be a bool, but this is list[int]; check its length, like 'len(xs) > 0'
```

Write what you mean: `if len(items) > 0`, `if name != ""`, `if (x ?? 0) > 0`.
For an optional, `if plant v = x`.

### `/` always gives a float, `//` rounds down

This part is the same as Python 3, including negative numbers:

```plum
drop(7 / 2, 10 / 2, 7 // 2, -7 // 2, -7 % 3)
```

```text output
3.5 5.0 3 -4 2
```

### Integers have 64 bits

Python's integers grow without limit. Plumlang's `int` is 64 bits, and
going past the end is an `OverflowError`, never a wrong number:

```plum fails
drop(2 ** 62)
drop(2 ** 64)
```

```text output
4611686018427387904
main.plum:2: OverflowError: integer overflow: 2 ** 64 doesn't fit in an int
  in <main>, line 2
```

### Lists and maps are copied, objects are shared

In Python, `b = a` makes two names for one list. In Plumlang, lists,
maps, sets and strings are values: `b = a` gives `b` its own copy. (The
copy is cheap: the data is shared until one side changes.) Tree objects
are shared, as everything is in Python.

```plum
plant a = [1, 2]
plant b = a
b.push(3)
drop(a, b)

tree User {
    name: str
    tags: list[str] = []
}

plant u = User("Ada")
plant v = u
v.tags.push("admin")
drop(u.tags)
```

```text output
[1, 2] [1, 2, 3]
["admin"]
```

### A function can't change the caller's list

Parameters are read-only, and since a list is a value, the function works
on its own copy. Changing it there changes nothing outside:

```plum
branch add_one(xs: list[int]) {
    xs.push(1)                      # changes the function's copy only
}

branch with_one(xs: list[int]) -> list[int] {
    plant out = xs
    out.push(1)
    return out
}

plant nums = [5]
add_one(nums)
drop(nums)
nums = with_one(nums)
drop(nums)
```

```text output
[5]
[5, 1]
main.plum:2:5: warning[W0403]: this changes the function's own copy of the parameter 'xs', never the caller's list, and the copy isn't used after; return the changed list instead
2 |     xs.push(1)                      # changes the function's copy only
  |     ^~~~~~~~~~
1 warning
```

Plum warns about this (W0403), since the change can't be seen outside.
Return the new list, as `with_one` does, or keep the data in a tree
object, which is shared. Assigning to a parameter (`xs = []`) is a
compile error.

### Types are fixed

A list holds one type, and an empty list or map needs its type written:

```plum nocheck
plant mixed = [1, "a"]       # error: a list holds one type of value
plant names = []             # error: can't tell what this empty list holds
plant names: list[str] = []  # fine
```

For data of mixed shape, such as JSON, use a `Json` value:
`plant body: Json = {"name": "Ada", "age": 36}`. For "this or that", use a
`kind`.

### Tuples

A function can return several values as a tuple, and the caller takes
it apart. The type is written `(int, int)`, and the brackets around a
tuple are always written, also where Python leaves them out:

```plum
branch min_max(xs: list[int]) -> (int, int) {
    return (xs.min() ?? 0, xs.max() ?? 0)
}

plant (low, high) = min_max([4, 9, 1, 7])
drop(low, high)

plant a = 1
plant b = 2
(a, b) = (b, a)
for (name, age) in [("Ada", 36), ("Alan", 41)] {
    drop(name, age, a, b)
}
```

```text output
1 9
Ada 36 2 1
Alan 41 2 1
```

Tuples never change, can be map keys and set members, and have no
one-item form. For data whose parts have names, a small tree reads
better.

### `none` is not `None`

`is None` doesn't exist; `is` tests types. Compare with `== none`, or
better, use `??` or `if plant`, which also give you the value without
its `?`.

```plum
plant scores = {"ada": 90}
plant s = scores.get("bob")
drop(s == none, (s ?? 0) + 1)
```

```text output
good 1
```

### `m[k]` throws, `m.get(k)` asks

As in Python, a missing key with `m[k]` is a `KeyError`. `m.get(k)`
gives an optional (`int?` here) rather than taking a default, so the
default goes after `??`.

### No negative indexes

`xs[-1]` is a compile error, not the last item. Use `xs.last()`, an
optional that is `none` for an empty list. Indexes are never negative
for strings either, and slices take two indexes from the start:
`xs[1..xs.len()]` for `xs[1:]`.

### Strings

- Strings use double quotes only. `'a'` is a compile error.
- `" ".join(words)` is `words.join(" ")`, a method of the list, and the
  list must hold strings: `nums.map((n) => str(n)).join(", ")`.
- `strip` is `trim`, `startswith` is `starts_with`, `splitlines` is
  `lines`, `str.find` gives `none` rather than `-1`.
- `"ab" * 3` is `"ab".repeat(3)`, and `[0] * 3` is `[0].repeat(3)`.
- `ord(c)` is `c.code()`, and `chr(n)` is `str.from_code(n)`.
- `isupper`, `islower` and `isalnum` are `is_upper`, `is_lower` and
  `is_alnum`, like `is_digit` and `is_alpha`.
- `"n = " + n` with an `int` is a compile error; write `"n = {n}"`.
- `len` counts characters, not bytes; `byte_len()` counts bytes.

### `good` and `bad`

The booleans are `good` and `bad`, and print that way. `true` and `false`
are accepted too, so code typed from habit works, but programs and
output use `good` and `bad`.

```plum
drop(true, 1 < 2, not good)
```

```text output
good good bad
```

### `drop`, not `print`

`print` is not a built-in. `drop` always takes parentheses and has no
`sep` or `end` arguments; use interpolation for the layout, and
`io.write` to print without a new line.

## Common functions

| Python | Plumlang |
|---|---|
| `print(a, b)` | `drop(a, b)` |
| `print(x, end="")` | `io.write(x)` (`seed io`) |
| `input("Name? ")` | `ask("Name? ")`, a `str?`: `none` at the end of input |
| `len(x)` | `len(x)` |
| `str(x)`, `int(s)`, `float(s)` | `str(x)`, `int(s)`, `float(s)` (`ParseError` on bad text) |
| `type(x).__name__` | `type_of(x)`, the checked type, like `list[int]` |
| `isinstance(x, T)` | `x is T` (traits, trees, errors) |
| `range(a, b)` | `a..b` (`a..=b` includes `b`) |
| `range(a, b, step)` | `a..b step s` |
| `list(range(a, b))` | `list(a..b)` |
| `enumerate(xs)` | `xs.enumerate()` |
| `zip(a, b)` | `for i in 0..len(a) { ... a[i] ... b[i] }` |
| `sorted(xs)`, `xs.sort()` | `xs.sorted()`, `xs.sort()` |
| `sorted(xs, key=f)` | `xs.sorted_by(f)` |
| `xs.reverse()`, `list(reversed(xs))` | `xs.reverse()`, `xs.reversed()` |
| `xs[0]`, `xs[-1]` | `xs[0]`, or `xs.first()` and `xs.last()`, a `T?` |
| `[x] * n` | `[x].repeat(n)` |
| `a, b = b, a` | `(a, b) = (b, a)` |
| `xs.append(x)`, `xs.insert(i, x)`, `xs.pop()` | `xs.push(x)`, `xs.insert(i, x)`, `xs.pop()` |
| `del xs[i]` | `xs.remove_at(i)` |
| `xs.extend(ys)` | `xs = xs + ys` |
| `xs.index(x)` | `xs.index_of(x)` |
| `[f(x) for x in xs if p(x)]` | `xs.filter(p).map(f)` |
| `any(...)`, `all(...)` | `xs.any(p)`, `xs.all(p)` |
| `next(x for x in xs if p(x))` | `xs.find(p)`, a `T?` |
| `sum(xs)` | `xs.sum()` |
| `max(xs)`, `min(xs)` | `xs.max()`, `xs.min()`, a `T?` |
| `max(xs, key=f)`, `min(xs, key=f)` | `xs.max_by(f)`, `xs.min_by(f)` |
| `max(a, b)`, `abs(x)`, `round(x, 2)` | `math.max(a, b)`, `math.abs(x)`, `math.round(x, 2)` (`seed math`) |
| `" ".join(words)` | `words.join(" ")` |
| `s.split(",")`, `s.split()` | `s.split(",")`, `s.split()` |
| `s.strip()`, `s.splitlines()` | `s.trim()`, `s.lines()` |
| `s.startswith(p)`, `s.endswith(p)` | `s.starts_with(p)`, `s.ends_with(p)` |
| `s.upper()`, `s.lower()`, `s.replace(a, b)` | the same |
| `ord(c)`, `chr(n)` | `c.code()`, `str.from_code(n)` |
| `x in xs`, `k in d`, `"lu" in s` | the same |
| `d.get(k, default)` | `d.get(k) ?? default` |
| `d.items()` | `for k, v in d { }` |
| `d.keys()`, `d.values()` | `d.keys()`, `d.values()` (lists) |
| `d.pop(k)` | `d.remove(k)` |
| `json.loads(s)`, `json.dumps(v)` | `json.parse(s)`, `json.stringify(v)` (`indent: 2` for `indent=2`) |
| `csv.reader`, `csv.DictReader` | `csv.parse(text)`, `csv.parse_records(text)` |
| `tomllib.loads(s)` | `toml.parse(s)` |
| `open(p).read()` | `fs.read(p)` |
| `open(p, "w").write(s)` | `fs.write(p, s)`; `fs.append(p, s)` to add to the end |
| `os.path.exists(p)`, `os.listdir(p)` | `fs.exists(p)`, `fs.list(p)` |
| `os.makedirs(p)`, `os.remove(p)`, `os.rename(a, b)` | `fs.make_dir(p)`, `fs.remove(p)`, `fs.rename(a, b)` |
| `os.path.join(a, b)` | `path.join([a, b])` (a list) |
| `os.path.basename(p)`, `os.path.dirname(p)` | `path.name(p)`, `path.parent(p)` |
| `sys.argv[1:]` | `os.args()` |
| `os.environ.get(k)` | `os.env(k)`, a `str?` |
| `os.getcwd()` | `os.cwd()` |
| `sys.exit(1)` | `exit(1)` |
| `subprocess.run(cmd, shell=True).returncode` | `os.run(cmd)` |
| `sys.stdin.read()` | `io.read_all()` |
| `time.time()` | `time.now()` |
| `time.perf_counter()` | `time.clock()` |
| `time.sleep(s)` | `time.sleep(s)` |
| `random.random()`, `random.randint(a, b)` | `math.random()`, `math.random_int(a, b)` |
| `random.seed(n)` | `math.seed_random(n)` |
| `hashlib.sha256(b).hexdigest()` | `hash.sha256(s)` |
| `base64.b64encode`, `b64decode` | `base64.encode(s)`, `base64.decode(s)` |
| `uuid.uuid4()` | `uuid.v4()` |
| `urllib.parse` | the `url` module |
| `requests.get(url)` | `http.get(url)` (`seed net.http`) |
| `http.server`, Flask | `http.server()` with routes (`seed net.http`) |
| `asyncio.gather`, threads | `spawn f(x)`, then `.wait()` |
| `queue.Queue` | `Channel[T]()` |
| `assert cond, msg` | `assert(cond, msg)` |

`plum stdlib` lists every module's functions with their signatures, and
`plum stdlib json` (or any module) lists one. The
[standard library](/docs/stdlib/) pages have examples for each.

## What's next

- [The tour](/docs/tour/): the language in eleven short steps.
- [Learn Plumlang](/docs/learn/): a guide with exercises, from values to a
  web service.
- [The cookbook](/docs/cookbook/): short recipes for everyday jobs.
- [The language on one page](/docs/reference/): everything, briefly.
