---
title: Trees, traits and kinds
nav: Trees, traits and kinds
metaTitle: Trees, traits and kinds · Learn Plumlang
description: Your own types in Plumlang. Trees with fields, methods, init and inheritance, the methods the language calls, traits, and kinds with exhaustive match.
lead: Three ways to make types of your own. A tree is an object with fields and methods, a trait is a promise of methods, and a kind is a fixed set of cases.
---

So far every value has had a built-in type. Real programs need their own:
an account, a shape, a command. Plumlang has three ways to make one:

- a **tree** groups fields and the methods that work on them, like a class;
- a **trait** lists methods that several trees promise to have;
- a **kind** is a type with a fixed set of cases, which may carry values.

The [tour](/docs/tour/trees/) introduced trees and
[kinds](/docs/tour/traits-and-kinds/). This chapter covers what you need
to design with them.

## Trees

A tree declares fields, with their types and maybe defaults, and methods.
Calling the tree's name makes an object; the arguments fill the fields in
order, and fields with defaults can be left out or named:

```plum
tree Plant {
    name: str
    height_cm: float = 0.0
    watered: int = 0

    branch water(amount_ml: int) {
        self.watered += amount_ml
        self.height_cm += amount_ml / 100
    }

    branch describe() -> str => "{self.name}, {self.height_cm:.1} cm"
}

plant basil = Plant("basil")
plant fern = Plant("fern", height_cm: 20)
basil.water(150)
basil.water(50)
drop(basil.describe(), "/", fern.describe())
drop(basil.watered)
```

```text output
basil, 2.0 cm / fern, 20.0 cm
200
```

Inside a method, `self` is the object, and fields are always reached
through it: `self.watered`, never a bare `watered`. So you can always tell
a field from a local variable.

### init: a constructor of your own

When the fields aren't what callers should pass, write an `init` method.
Calls to the tree's name then call `init`, which must set every field
without a default before doing anything else:

```plum
tree Temperature {
    celsius: float

    branch init(value: float, unit: str = "C") {
        self.celsius = if unit == "F" { (value - 32) * 5 / 9 } else { value }
    }

    branch fahrenheit() -> float => self.celsius * 9 / 5 + 32
}

plant boiling = Temperature(212, unit: "F")
plant body = Temperature(37)
drop(boiling.celsius, body.fahrenheit())
```

```text output
100.0 98.6
```

### Objects are shared

Tree objects are the one thing in Plumlang that isn't copied. Assigning
or passing an object shares it, so a change through one name shows
through every name:

```plum
tree Counter {
    count: int = 0
    branch add() {
        self.count += 1
    }
}

branch add_three(c: Counter) {
    c.add()
    c.add()
    c.add()
}

plant clicks = Counter()
plant same = clicks
same.add()
add_three(clicks)
drop(clicks.count, same.count)
```

```text output
4 4
```

The parameter `c` is read-only, so the function can't make it point at
another `Counter`, but it can call methods that change the object. That's
the point of an object: one thing, with a state, that several parts of
the program use.

For the same reason, `a == b` on two objects asks "are these the same
object?", unless the tree says what equal means (below).

### Private fields and methods

A field or method whose name starts with `_` can only be used inside the
tree's own methods (and those of trees that extend it). Use it for the
parts of an object that callers shouldn't touch:

```plum fails
tree Account {
    owner: str
    _balance: int = 0

    branch deposit(amount: int) {
        if amount > 0 {
            self._balance += amount
        }
    }
    branch balance() -> int => self._balance
}

plant acct = Account("Ada")
acct.deposit(100)
drop(acct.balance())
acct._balance = 1000000
```

```text output
main.plum:16:1: error[E0423]: '_balance' is private to Account: names starting with '_' can only be used in its methods
16 | acct._balance = 1000000
   | ^~~~~~~~~~~~~
1 error
For more about this error, run `plum explain E0423`.
```

Now `deposit` is the only way to change the balance, and it can refuse
bad amounts.

## Methods the language calls

Some method names mean something to the language. Give a tree one of
them, and the tree works with the matching operator or function:

| Method | Used by |
|---|---|
| `to_str() -> str` | `drop`, `str()`, interpolation, printing inside a list |
| `equals(other: T) -> bool` | `==` and `!=`, `contains`, `index_of`, `in` |
| `compare(other: T) -> int` | `<`, `<=`, `>`, `>=`, `sort()`, `sorted()` |
| `plus`, `minus`, `times`, `divided_by`, `negate` | `+`, `-`, `*`, `/`, unary `-` |

`compare` returns a negative number if `self` comes first, zero if
neither does, and a positive number if `other` comes first. Here is a
money type with all of them:

```plum
tree Money {
    cents: int

    branch plus(other: Money) -> Money => Money(self.cents + other.cents)
    branch times(k: int) -> Money => Money(self.cents * k)
    branch equals(other: Money) -> bool => self.cents == other.cents
    branch compare(other: Money) -> int => self.cents - other.cents
    branch to_str() -> str => "${self.cents // 100}.{"{self.cents % 100}".pad_start(2, "0")}"
}

plant coffee = Money(350)
plant cake = Money(425)
plant bill = coffee * 2 + cake
drop(bill)
drop(coffee == Money(350), coffee < cake)
drop([cake, bill, coffee].sorted())
```

```text output
$11.25
good good
[$3.50, $4.25, $11.25]
```

Without `to_str`, an object prints as `<Money>`. Without `equals`,
`coffee == Money(350)` would be `bad`: two different objects. Money is
kept in whole cents, an `int`, so sums are exact; floats can't hold most
decimal fractions exactly.

## Inheritance

A tree can extend one other tree. It gets the parent's fields and
methods, can add its own, and can replace (*override*) methods.
`super.method()` calls the parent's version:

```plum
tree Animal {
    name: str
    branch sound() -> str => "..."
    branch intro() -> str => "{self.name} says {self.sound()}"
}

tree Dog : Animal {
    branch sound() -> str => "woof"
}

tree Puppy : Dog {
    branch sound() -> str => super.sound() + " (squeaky)"
}

plant pets: list[Animal] = [Dog("Rex"), Puppy("Bit"), Animal("Plain")]
for pet in pets {
    drop(pet.intro(), pet is Dog)
}
```

```text output
Rex says woof good
Bit says woof (squeaky) good
Plain says ... bad
```

A `Dog` can go wherever an `Animal` is expected, as in `pets`, and calling
`sound()` runs the method of the object's own tree. `is` asks whether an
object is of a tree, or of one that extends it. An override must have
exactly the same parameters and result as the method it replaces.

Keep inheritance shallow. When trees only need to share what they *can
do*, not what they *are*, a trait is usually the better tool.

## Traits

A trait lists methods. A tree that names the trait after `:` promises to
have them, and the compiler checks the promise. A trait can also give a
method a default body, which trees can keep or replace:

```plum
seed math

trait Shape {
    branch area() -> float
    branch name() -> str => "shape"
    branch label() -> str => "{self.name()} of area {self.area():.2}"
}

tree Circle : Shape {
    radius: float
    branch area() -> float => math.PI * self.radius ** 2
    branch name() -> str => "circle"
}

tree Square : Shape {
    side: float
    branch area() -> float => self.side ** 2
}

branch total_area(shapes: list[Shape]) -> float {
    return shapes.map((s) => s.area()).sum()
}

plant shapes: list[Shape] = [Circle(1), Square(2), Circle(0.5)]
for s in shapes.sorted_by((s) => s.area()) {
    drop(s.label())
}
drop("total: {total_area(shapes):.2}")
```

```text output
circle of area 0.79
circle of area 3.14
shape of area 4.00
total: 7.93
```

`total_area` works on any list of shapes, including kinds of shape that
don't exist yet. A tree can have a parent tree and several traits:
`tree Dog : Animal, Show, Order { }`.

## Kinds

A kind is a type with a fixed list of cases. The simplest are plain
names:

```plum
kind Light { Red, Amber, Green }

branch next(light: Light) -> Light => match light {
    Red => Light.Green
    Green => Light.Amber
    Amber => Light.Red
}

plant light = Light.Red
for _ in 0..4 {
    drop(light)
    light = next(light)
}
```

```text output
Light.Red
Light.Green
Light.Amber
Light.Red
```

Inside a `match` on a kind, the cases are written bare: `Red`, not
`Light.Red`. And the `match` needs no `else`, because the compiler knows
every case. Forget one, and it says which:

```plum fails
kind Light { Red, Amber, Green }

branch next(light: Light) -> Light => match light {
    Red => Light.Green
    Green => Light.Amber
}

drop(next(Light.Red))
```

```text output
main.plum:3:39: error[E0503]: this match doesn't cover the case 'Amber' of Light; add it or an 'else' arm
3 | branch next(light: Light) -> Light => match light {
  |                                       ^~~~~~~~~~~~~
1 error
For more about this error, run `plum explain E0503`.
```

This is the main reason to use a kind: when you add a case later, every
`match` that doesn't handle it yet stops compiling, and the error points
at each one.

### Cases that carry values

A case can carry values, like a small tree of its own. `match` takes them
out by position:

```plum
kind Payment {
    Cash
    Card(last4: str)
    Voucher(code: str, value: int)
}

branch describe(p: Payment) -> str => match p {
    Cash => "cash"
    Card(digits) => "card ending {digits}"
    Voucher(code, value) => "voucher {code} worth {value}"
}

plant payments = [Payment.Cash, Payment.Card("4242"), Payment.Voucher("SPRING", 10)]
for p in payments {
    drop(describe(p))
}
drop(payments[1] == Payment.Card("4242"))
```

```text output
cash
card ending 4242
voucher SPRING worth 10
good
```

Kinds are values, like numbers and strings: they are copied, and two are
equal when they are the same case with equal contents. A case may even
hold values of its own kind, which makes kinds good for trees of data,
like this calculator:

```plum
kind Expr {
    Num(value: int)
    Add(left: Expr, right: Expr)
    Mul(left: Expr, right: Expr)
}

branch eval(e: Expr) -> int => match e {
    Num(v) => v
    Add(a, b) => eval(a) + eval(b)
    Mul(a, b) => eval(a) * eval(b)
}

branch show(e: Expr) -> str => match e {
    Num(v) => "{v}"
    Add(a, b) => "({show(a)} + {show(b)})"
    Mul(a, b) => "{show(a)} * {show(b)}"
}

plant e = Expr.Mul(Expr.Add(Expr.Num(2), Expr.Num(3)), Expr.Num(4))
drop(show(e), "=", eval(e))
```

```text output
(2 + 3) * 4 = 20
```

## Tree, trait or kind?

- Use a **tree** for a thing with a state that changes over time, which
  several parts of a program share: an account, a connection, a game.
- Use a **trait** when different trees must answer the same questions, and
  code should work with any of them.
- Use a **kind** for a value that is one of a fixed set of shapes: a
  command, a token, a result, a message between [tasks](/docs/learn/tasks-and-channels/).
  Kinds are plain values, so they are easy to compare, copy and send.

## Exercises

**1. A stack.** Write a tree `Stack` with a private `_items: list[int]`
and methods `push(x)`, `pop() -> int`, `size() -> int` and `to_str`.
Push 1, 2 and 3, pop once, and print the stack.

:::answer
```plum
tree Stack {
    _items: list[int] = []

    branch push(x: int) {
        self._items.push(x)
    }
    branch pop() -> int => self._items.pop()
    branch size() -> int => len(self._items)
    branch to_str() -> str => "Stack{self._items}"
}

plant s = Stack()
s.push(1)
s.push(2)
s.push(3)
drop(s.pop(), s.size(), s)
```

```text output
3 2 Stack[1, 2]
```

`pop()` on an empty stack throws the list's `IndexError`, which is a fair
answer to a mistake. [Chapter 7](/docs/learn/optionals-and-errors/) shows
how to give back `none` instead.
:::

**2. Versions in order.** Write a tree `Version` with `major`, `minor` and
`patch` fields, a `compare` method and a `to_str`, and sort
`[Version(1, 10, 0), Version(1, 2, 3), Version(0, 9, 9)]`.

:::answer
Compare the major numbers first, then the minor ones, then the patch.

```plum
tree Version {
    major: int
    minor: int
    patch: int

    branch compare(other: Version) -> int {
        if self.major != other.major {
            return self.major - other.major
        }
        if self.minor != other.minor {
            return self.minor - other.minor
        }
        return self.patch - other.patch
    }

    branch to_str() -> str => "{self.major}.{self.minor}.{self.patch}"
}

plant versions = [Version(1, 10, 0), Version(1, 2, 3), Version(0, 9, 9)]
drop(versions.sorted())
```

```text output
[0.9.9, 1.2.3, 1.10.0]
```

Comparing them as text would put `1.10.0` before `1.2.3`. Tuples sort
item by item, so a tuple key does the same without a `compare` method:
`versions.sorted_by((v) => (v.major, v.minor, v.patch))`. The standard
[`semver`](/docs/stdlib/semver/) module does all of this for version
strings.
:::

**3. More calculator.** Add a `Neg(inner: Expr)` case to the `Expr` kind
above, for minus a number. What does the compiler say before you update
`eval` and `show`? Then update them.

:::answer
Before the update, each `match` reports that it doesn't cover `Neg`. Then:

```plum
kind Expr {
    Num(value: int)
    Add(left: Expr, right: Expr)
    Mul(left: Expr, right: Expr)
    Neg(inner: Expr)
}

branch eval(e: Expr) -> int => match e {
    Num(v) => v
    Add(a, b) => eval(a) + eval(b)
    Mul(a, b) => eval(a) * eval(b)
    Neg(a) => -eval(a)
}

branch show(e: Expr) -> str => match e {
    Num(v) => "{v}"
    Add(a, b) => "({show(a)} + {show(b)})"
    Mul(a, b) => "{show(a)} * {show(b)}"
    Neg(a) => "-{show(a)}"
}

plant e = Expr.Add(Expr.Num(10), Expr.Neg(Expr.Mul(Expr.Num(2), Expr.Num(3))))
drop(show(e), "=", eval(e))
```

```text output
(10 + -2 * 3) = 4
```
:::

## What's next

Next, [optionals and errors](/docs/learn/optionals-and-errors/): values
that may be missing, and operations that may fail.

The exact rules are in the specification's
[trees](/docs/language/trees-classes-and-objects/) section.
