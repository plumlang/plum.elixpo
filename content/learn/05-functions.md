---
title: Functions and closures
nav: Functions and closures
metaTitle: Functions and closures · Learn Plumlang
description: Functions in Plumlang. Parameters and results, default and named arguments, recursion, function types, lambdas, higher-order functions and closures.
lead: Functions name a piece of work. In Plumlang they are also values, so you can pass them around, store them, and make new ones.
---

A function is declared with `branch`. The [tour](/docs/tour/functions/)
showed how to declare and call one. This chapter goes further: the rules
the compiler checks, recursion, and functions as values, including
closures, which remember the variables around them.

## Declaring functions

Parameters always have their types written, and so does the result, after
`->`. A function that gives nothing back has no `->`:

```plum
branch area(width: float, height: float) -> float {
    return width * height
}

branch report(label: str, value: float) {
    drop("{label}: {value:.1}")
}

report("Garden", area(4.5, 3))
```

```text output
Garden: 13.5
```

Why must the types be written, when the compiler can work out the type of
a variable? Because a function is a promise to its callers. With the
types written, a mistake inside a function is reported inside it, and a
mistake in a call is reported at the call, not somewhere far away.

When the body is one expression, `=>` replaces the braces and the
`return`:

```plum
branch square(x: int) -> int => x * x
branch is_even(n: int) -> bool => n % 2 == 0

drop(square(12), is_even(7))
```

```text output
144 bad
```

### Every path returns

A function with a result must return a value whichever way it goes. The
compiler checks:

```plum fails
branch sign(n: int) -> str {
    if n > 0 {
        return "plus"
    } else if n < 0 {
        return "minus"
    }
}

drop(sign(0))
```

```text output
main.plum:2:5: error[E0501]: 'sign' doesn't return a value on every path; add a 'return' after this
2 |     if n > 0 {
  |     ^~~~~~~~~~
1 error
For more about this error, run `plum explain E0501`.
```

`sign(0)` falls through both branches. Adding `return "zero"` at the end
fixes it. A function can return early from anywhere, which often makes
code flatter: check for the odd cases first, return, and let the main
case run at the end.

### Order doesn't matter

A function can be called above the line where it's declared, so you can
put the main code first and the helpers below it, or the other way round.

## Default and named arguments

A parameter can have a default, used when the caller leaves it out. A
call can name its arguments, after the positional ones, to skip a default
or to make a call clearer:

```plum
branch greet(name: str, greeting: str = "Hello", excited: bool = bad) -> str {
    plant end = if excited { "!" } else { "." }
    return "{greeting}, {name}{end}"
}

drop(greet("Ada"))
drop(greet("Ada", "Welcome"))
drop(greet("Ada", excited: good))
drop(greet(greeting: "Hi", name: "Alan"))
```

```text output
Hello, Ada.
Welcome, Ada.
Hello, Ada!
Hi, Alan.
```

A default must be a constant or a literal. Named arguments are worth using
for `bool`s: `greet("Ada", excited: good)` says what `good` means, and
`greet("Ada", "Hello", good)` doesn't.

## Parameters are read-only

Inside a function, its parameters are constants. Assigning to one is a
compile error. Lists, maps and sets passed in are
[copies](/docs/learn/collections/#collections-are-values), so a function
can't change its caller's collections. It returns new ones instead:

```plum
branch without(items: list[str], unwanted: str) -> list[str] {
    return items.filter((item) => item != unwanted)
}

plant basket = ["plum", "fig", "plum", "pear"]
plant fewer = without(basket, "plum")
drop(basket)
drop(fewer)
```

```text output
["plum", "fig", "plum", "pear"]
["fig", "pear"]
```

## Giving back more than one value

A function has one result, but the result can be a
[tuple](/docs/learn/collections/#tuples), and the caller takes it apart:

```plum
branch split_name(full: str) -> (str, str) {
    plant space = full.find(" ") ?? len(full)
    return (full[0..space], full[space..len(full)].trim())
}

plant (first, last) = split_name("Grace Hopper")
drop(last, first)
plant (only, _) = split_name("Plato")
drop(only)
```

```text output
Hopper Grace
Plato
```

When the values deserve names, or there are more than two or three of
them, return a [tree](/docs/learn/trees-traits-kinds/) instead.

## Recursion

A function may call itself. Each call has its own parameters and
variables:

```plum
branch factorial(n: int) -> int {
    if n <= 1 {
        return 1
    }
    return n * factorial(n - 1)
}

branch fib(n: int) -> int => if n < 2 { n } else { fib(n - 1) + fib(n - 2) }

drop(factorial(20))
drop([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => fib(n)))
```

```text output
2432902008176640000
[0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
```

Calls can nest 10,000 deep. Past that, the program stops with an `Error`
saying "too much recursion", and a stack trace, rather than crashing.

There is one exception. When a function's last act is `return f(...)`,
calling itself (a *tail call*), the new call replaces the current one
instead of going on top of it. Such a function can recurse as deep as it
likes:

```plum
branch count_digits(n: int, so_far: int = 1) -> int {
    if n < 10 {
        return so_far
    }
    return count_digits(n // 10, so_far + 1)
}

branch sum_to(n: int, total: int = 0) -> int {
    if n == 0 {
        return total
    }
    return sum_to(n - 1, total + n)
}

drop(count_digits(9045), sum_to(100000))
```

```text output
4 5000050000
```

`sum_to` calls itself 100,000 times, and works, because the call is the
whole of the `return`. `return n + sum_to(n - 1)` would not be a tail call:
the addition still has to happen after the call comes back.

## Functions are values

A function can be stored in a variable, passed to another function, put
in a list or a map, and returned. Its type is written with its parameter
types and its result: `(int) -> int` takes an `int` and gives an `int`,
`(str, int) -> bool` takes two values, and `() -> none` takes nothing and
gives nothing.

```plum
branch twice(f: (int) -> int, x: int) -> int => f(f(x))
branch add_one(x: int) -> int => x + 1

drop(twice(add_one, 5))
drop(twice((x) => x * 3, 2))

plant ops: map[str, (int, int) -> int] = {
    "add": (a, b) => a + b,
    "mul": (a, b) => a * b,
}
for name, op in ops {
    drop(name, op(6, 7))
}
```

```text output
7
18
add 13
mul 42
```

A declared function is passed by its name, `add_one`, without brackets.
A *lambda* is a function written in place: `(x) => x * 3`. Where the
context says what the parameter types are, as when passing a lambda to
`twice` or storing it in `ops`, you can leave them out. Where it doesn't,
write them: `plant triple = (x: int) => x * 3`.

A lambda with more to do takes a block, with `return`:

```plum
plant classify = (n: int) => {
    if n < 0 {
        return "negative"
    }
    return if n == 0 { "zero" } else { "positive" }
}
drop(classify(-3), classify(0), classify(8))
```

```text output
negative zero positive
```

## Closures

A lambda can use the variables around it. It *captures* them, and sees
their current values when it runs, not the values when it was made:

```plum
plant rate = 0.1
plant tax = (amount: float) => amount * rate
drop(tax(50))
rate = 0.2
drop(tax(50))
```

```text output
5.0
10.0
```

A function that makes and returns a lambda can give it parameters to
remember. Each call makes a new function with its own captured values:

```plum
branch multiplier(factor: int) -> (int) -> int {
    return (x) => x * factor
}

plant double = multiplier(2)
plant triple = multiplier(3)
drop(double(10), triple(10))
drop([1, 2, 3].map(triple))
```

```text output
20 30
[3, 6, 9]
```

A lambda can also change a variable it captures, when that variable is
declared in the function around it. The variable then lives on as long as
the lambda does. This is how a function keeps state between calls without
a tree:

```plum
branch make_counter() -> () -> int {
    plant count = 0
    return () => {
        count += 1
        return count
    }
}

plant tickets = make_counter()
plant visitors = make_counter()
drop(tickets(), tickets(), tickets())
drop(visitors())
```

```text output
1 2 3
1
```

`tickets` and `visitors` each have their own `count`. Nothing outside the
lambda can reach it, so the only way to change the count is to call the
counter. When state grows beyond a number or two, a
[tree](/docs/learn/trees-traits-kinds/) with fields and methods says more
clearly what is going on.

## Documenting a function

`##` comments right above a declaration are its documentation, in
Markdown. Editors show them when you hover over a call, through the
[language server](/docs/tools/lsp/):

```plum
## The price after `percent` off, rounded to cents.
##
## `percent` is from 0 to 100.
branch discounted(price: float, percent: float) -> float {
    return int(price * (100 - percent)) / 100
}

drop(discounted(19.99, 15))
```

```text output
16.99
```

## Exercises

**1. Compose.** Write `compose(f, g)`, which takes two `(int) -> int`
functions and gives a function that applies `g` and then `f`. Use it to
make `inc_then_double`.

:::answer
```plum
branch compose(f: (int) -> int, g: (int) -> int) -> (int) -> int {
    return (x) => f(g(x))
}

plant inc_then_double = compose((x) => x * 2, (x) => x + 1)
drop(inc_then_double(4))
```

```text output
10
```
:::

**2. Apply n times.** Write `apply_n(f, n, x)`, which applies `f` to `x`
`n` times, as a tail-recursive function. Check it on `(x) => x + 2` with
`n` = 50,000.

:::answer
The recursive call is the whole of the `return`, so it is a tail call,
and 50,000 calls are no problem.

```plum
branch apply_n(f: (int) -> int, n: int, x: int) -> int {
    if n == 0 {
        return x
    }
    return apply_n(f, n - 1, f(x))
}

drop(apply_n((x) => x + 2, 50000, 0))
```

```text output
100000
```
:::

**3. A running average.** Write `make_averager()`, which returns a
function that takes a number, adds it to everything it was given before,
and returns the average so far.

:::answer
The lambda captures two variables of `make_averager`, and changes both.

```plum
branch make_averager() -> (float) -> float {
    plant total = 0.0
    plant count = 0
    return (x) => {
        total += x
        count += 1
        return total / count
    }
}

plant average = make_averager()
drop(average(10), average(20), average(60))
```

```text output
10.0 15.0 30.0
```
:::

## What's next

Next, [trees, traits and kinds](/docs/learn/trees-traits-kinds/): types
of your own, with fields, methods and shared behaviour.

The exact rules are in the specification's
[functions](/docs/language/functions/) section.
