---
title: Collections
nav: Collections
metaTitle: Lists, maps and sets · Learn Plumlang
description: Lists, maps, sets and tuples in Plumlang. Their methods, map, filter and reduce, nested collections, and value semantics with copy-on-write.
lead: Lists keep things in order, maps look things up by key, and sets keep each thing once. All three are values.
---

Plumlang has three collections built in. Each holds values of one type,
written in square brackets:

| Type | Holds | Literal |
|---|---|---|
| `list[T]` | values of type `T`, in order | `[1, 2, 3]` |
| `map[K, V]` | values of type `V`, by keys of type `K` | `{"plum": 3, "fig": 1}` |
| `set[T]` | values of type `T`, each once | `set([1, 2, 3])` |

A fourth type, the *tuple*, keeps a few values of any types together,
like `("plum", 3)`; it comes at the [end of the chapter](#tuples).

The [tour](/docs/tour/collections/) showed the basics. This chapter covers
the methods you'll use every day, collections inside collections, and the
most important rule: collections are values.

## Lists

A list grows and shrinks at its end with `push` and `pop`, and anywhere
with `insert` and `remove_at`. `pop` and `remove_at` give back the item
they took out:

```plum
plant queue = ["Ada", "Grace"]
queue.push("Alan")
queue.insert(0, "Linus")
drop(queue)

plant last = queue.pop()
plant first = queue.remove_at(0)
drop(first, last, queue)
```

```text output
["Linus", "Ada", "Grace", "Alan"]
Linus Alan ["Ada", "Grace"]
```

Other methods ask questions about a list. Those that might find nothing
give an optional (`int?`, `T?`), which you'll handle with `??`:

```plum
plant scores = [72, 95, 88, 95]
drop(scores.contains(88), 60 in scores)
drop(scores.index_of(95), scores.index_of(60))
drop(scores.index_of(60) ?? -1)
```

```text output
good bad
1 none
-1
```

### First, last, largest

A few methods answer the everyday questions. `first()`, `last()`,
`max()` and `min()` are optionals too, `none` for an empty list;
`sum()` adds up a list of numbers:

```plum
plant scores = [72, 95, 88, 61]
drop(scores.first(), scores.last())
drop(scores.max(), scores.min(), scores.sum())
drop(scores.reversed())

plant words = ["fig", "banana", "plum"]
drop(words.max_by((w) => len(w)) ?? "", words.min_by((w) => len(w)) ?? "")
```

```text output
72 61
95 61 316
[61, 88, 95, 72]
banana fig
```

`max_by` and `min_by` give the item with the largest or smallest key,
here the longest and shortest word. Indexes never count from the end:
`scores[-1]` is a compile error that points you to `last()`.

Two ways to make a list: `[0].repeat(4)` is `[0, 0, 0, 0]`, and
`list(1..=5)` is `[1, 2, 3, 4, 5]`, the numbers of a
[range](/docs/learn/control-flow/#for).

### Sorting

`sort()` sorts a list in place; `sorted()` leaves it alone and gives a
sorted copy. `sorted_by` sorts by a key that you compute for each item,
and keeps items with equal keys in their original order:

```plum
plant names = ["pear", "Fig", "plum", "apple"]
drop(names.sorted())
drop(names.sorted_by((name) => name.lower()))
drop(names.sorted_by((name) => len(name)))
names.sort()
names.reverse()
drop(names)
```

```text output
["Fig", "apple", "pear", "plum"]
["apple", "Fig", "pear", "plum"]
["Fig", "pear", "plum", "apple"]
["plum", "pear", "apple", "Fig"]
```

To sort from largest to smallest by a number, negate the key:
`sorted_by((p) => -p.score)`. `reverse()` turns a list around in place,
as above; `reversed()` gives a reversed copy, like `sorted()`.

### map, filter, reduce

These three take a function and give a new list (or, for `reduce`, one
value). `(n) => n * n` is a *lambda*, a small function written in place;
[chapter 5](/docs/learn/functions/) covers them.

```plum
plant numbers = [1, 2, 3, 4, 5, 6]
drop(numbers.map((n) => n * n))
drop(numbers.filter((n) => n % 2 == 0))
drop(numbers.reduce((total, n) => total + n, 0))
drop(numbers.any((n) => n > 5), numbers.all((n) => n > 0))
drop(numbers.find((n) => n > 3) ?? 0)
```

```text output
[1, 4, 9, 16, 25, 36]
[2, 4, 6]
21
good good
4
```

- `map(f)` gives a list of `f(item)` for every item; its type may differ,
  as in `map((n) => "{n}")`, a `list[str]`.
- `filter(f)` keeps the items for which `f` gives `good`.
- `reduce(f, start)` carries a value through the list: here a running
  total, starting from `0`, which `numbers.sum()` gives too. `reduce` is
  for the totals that have no method of their own, like a product.
- `any`, `all` and `find` stop as soon as they know the answer.

They chain, so a small pipeline reads top to bottom:

```plum
plant words = ["plum", "Kiwi", "fig", "Pear", "banana"]
plant result = words.
    filter((w) => len(w) <= 4).
    map((w) => w.lower()).
    sorted().
    join(", ")
drop(result)
```

```text output
fig, kiwi, pear, plum
```

A line that ends with `.` carries on to the next, so each step can have a
line of its own. The `.` goes at the end of the line: a line that starts
with `.` is a new statement, and an error.

### Walking a list with indexes

`for item in list` walks the items. When you also need each item's
position, use `enumerate()`:

```plum
plant podium = ["Ada", "Grace", "Alan"]
for i, name in podium.enumerate() {
    drop("{i + 1}. {name}")
}
```

```text output
1. Ada
2. Grace
3. Alan
```

## Maps

A map's keys are `int`, `str`, `bool`, `byte`, a `kind`, or a
[tuple](#tuples) of these. It remembers the
order keys were first added, and `for key, value in map` walks them in
that order.

```plum
plant stock = {"plum": 12, "fig": 0}
stock["pear"] = 7
stock["plum"] -= 2
plant removed = stock.remove("fig")
drop(stock, removed)
drop(stock.keys(), stock.values())
drop(stock.get("kiwi"), stock.get("kiwi") ?? 0, "pear" in stock)
```

```text output
{"plum": 10, "pear": 7} 0
["plum", "pear"] [10, 7]
none 0 good
```

`stock["kiwi"]` would throw a `KeyError`, because the key isn't there.
`get` asks instead, and gives `none` for a missing key, so `get(key) ??
default` is the safe way to read.

### Counting and grouping

Two patterns cover most uses of a map. To **count**, add one to the count
so far, which starts at zero:

```plum
plant text = "the plum and the pear and the fig"
plant counts: map[str, int] = {:}
for word in text.split() {
    counts[word] = (counts.get(word) ?? 0) + 1
}
drop(counts)

plant top = counts.keys().max_by((w) => counts[w]) ?? ""
drop(top, counts[top])
```

```text output
{"the": 3, "plum": 1, "and": 2, "pear": 1, "fig": 1}
the 3
```

To **group**, make a list for each key the first time you see the key,
then push onto it:

```plum
plant fruits = ["plum", "pear", "fig", "peach", "fig tree"]
plant by_letter: map[str, list[str]] = {:}
for fruit in fruits {
    plant letter = fruit[0]
    if not (letter in by_letter) {
        by_letter[letter] = []
    }
    by_letter[letter].push(fruit)
}
drop(by_letter)
```

```text output
{"p": ["plum", "pear", "peach"], "f": ["fig", "fig tree"]}
```

`by_letter[letter].push(fruit)` changes the list inside the map. Changes
through an index or a key reach into the collection, however deep.

## Sets

A set holds each value once, and answers "is this in it?" quickly. Making
a set from a list removes duplicates, and keeps the first of each in
order:

```plum
plant visits = ["Ada", "Alan", "Ada", "Grace", "Alan"]
plant people = set(visits)
drop(people, len(people))
people.add("Linus")
people.remove("Alan")
drop(people.contains("Ada"), "Alan" in people)
for person in people {
    drop(person)
}
```

```text output
set(["Ada", "Alan", "Grace"]) 3
good bad
Ada
Grace
Linus
```

## Empty collections need a type

`[]` and `{:}` hold nothing, so they say nothing about their type. Write
it on the variable:

```plum
plant names: list[str] = []
plant ages: map[str, int] = {:}
plant no_ids: list[int] = []
plant seen = set(no_ids)
names.push("Ada")
ages["Ada"] = 36
seen.add(7)
drop(names, ages, seen)
```

```text output
["Ada"] {"Ada": 36} set([7])
```

An empty set is made from an empty list that has a type, as `seen` is
here: `set(no_ids)` is an empty `set[int]`.

A list holds one type. `[1, "two"]` is a compile error: the first item
says `list[int]`, and `"two"` isn't an `int`. To keep a few values of
different types together, make a [tuple](#tuples), or a
[tree](/docs/learn/trees-traits-kinds/) when the values need names.

## Collections are values

This is the rule that matters most. **Assigning a collection, or passing
it to a function, gives the receiver its own copy.** Changing the copy
never changes the original:

```plum
plant original = [1, 2, 3]
plant copy = original
copy.push(4)
copy[0] = 100
drop(original)
drop(copy)
```

```text output
[1, 2, 3]
[100, 2, 3, 4]
```

The same holds all the way down: a list of lists is copied as a whole.

```plum
plant grid = [[1, 2], [3, 4]]
plant draft = grid
draft[0][0] = 99
drop(grid, draft)
```

```text output
[[1, 2], [3, 4]] [[99, 2], [3, 4]]
```

### Copies are cheap

Copying sounds slow, but it isn't. A copy shares its data with the
original until one of them changes; only then is the data copied, and
only the part that changes. This is called *copy-on-write*. So passing a
large list to a function costs nothing, and you never need to copy a list
"to be safe".

### Functions can't change your list

A function's parameters are read-only, and they are copies. A function
that wants to change a list returns a new one, and the caller decides
what to do with it:

```plum
branch with_bonus(scores: list[int], bonus: int) -> list[int] {
    return scores.map((s) => s + bonus)
}

plant scores = [70, 85]
plant curved = with_bonus(scores, 5)
drop(scores, curved)
scores = with_bonus(scores, 10)
drop(scores)
```

```text output
[70, 85] [75, 90]
[80, 95]
```

So when you call a function, you know it hasn't changed your values, and
when you read a function, you know it can't change its caller's.

### Except tree objects

The objects of your own types, [trees](/docs/learn/trees-traits-kinds/),
work the other way: they are *shared*. A list of tree objects copies the
list, but both lists hold the same objects:

```plum
tree Pot {
    name: str
    height: int = 0
}

plant pots = [Pot("plum"), Pot("fig")]
plant other = pots
other.push(Pot("pear"))
other[0].height = 30
drop(len(pots), len(other), pots[0].height)
```

```text output
2 3 30
```

`other` got its own list, so `push` didn't reach `pots`. But `other[0]`
and `pots[0]` are the same `Pot`, so its new height shows through both.
Values are copied; objects are shared. Chapter 6 says more.

## Tuples

A *tuple* holds a fixed number of values, of any types, in order:
`("plum", 3)` is a `(str, int)`. `t.0` and `t.1` read its items, and
`plant (a, b) = t` takes it apart into variables. That makes a tuple the
way for a function to give back two values:

```plum
branch min_max(xs: list[int]) -> (int, int) {
    return (xs.min() ?? 0, xs.max() ?? 0)
}

plant (low, high) = min_max([4, 9, 1, 7])
drop(low, high)

plant pair = ("plum", 3)
drop(pair, pair.0, pair.1)

plant a = 1
plant b = 2
(a, b) = (b, a)
drop(a, b)
```

```text output
1 9
("plum", 3) plum 3
2 1
```

`(a, b) = (b, a)` swaps two variables. `_` skips an item you don't
need: `plant (_, high) = min_max(xs)`.

A `for` loop takes tuples apart too, and a tuple can be a map key, for
things that are found by two values at once, like squares on a board:

```plum
seed math

plant moves = [("Ada", 3), ("Alan", 5), ("Ada", 4)]
plant best: map[str, int] = {:}
for (name, points) in moves {
    best[name] = math.max(best.get(name) ?? 0, points)
}
drop(best)

plant board: map[(int, int), str] = {:}
board[(0, 0)] = "X"
board[(1, 2)] = "O"
drop(board.get((1, 2)) ?? ".", board.get((2, 2)) ?? ".")
```

```text output
{"Ada": 4, "Alan": 5}
O .
```

Tuples are values that never change: `pair.0 = "fig"` is an error, so
make a new tuple instead. They compare with `==`, and sort item by item,
so `sorted()` on a list of tuples sorts by the first item, then the
second. There is no tuple of one item, and no empty tuple.

Use a tuple for a couple of values that travel together for a moment,
like a result and its count. When the values deserve names, or the
thing has methods, a [tree](/docs/learn/trees-traits-kinds/) says more.

## Exercises

**1. Word lengths.** Given `["plum", "fig", "banana", "kiwi"]`, print a
map from each word to its length, then the words of length 4 joined with
`" & "`.

:::answer
```plum
plant words = ["plum", "fig", "banana", "kiwi"]
plant lengths: map[str, int] = {:}
for w in words {
    lengths[w] = len(w)
}
drop(lengths)
drop(words.filter((w) => len(w) == 4).join(" & "))
```

```text output
{"plum": 4, "fig": 3, "banana": 6, "kiwi": 4}
plum & kiwi
```
:::

**2. The largest.** Find the largest number in `[12, 7, 31, 4, 31, 9]`,
then the index of its first appearance.

:::answer
`max()` gives an `int?`, since an empty list has no largest item, so
`??` gives a default.

```plum
plant numbers = [12, 7, 31, 4, 31, 9]
plant largest = numbers.max() ?? 0
drop(largest, numbers.index_of(largest) ?? -1)
```

```text output
31 2
```

`reduce` can do it too, carrying the largest so far:
`numbers.reduce((best, n) => if n > best { n } else { best }, numbers[0])`.
:::

**3. Copies.** What does this print? Work it out before you run it.

```plum
plant a = {"x": [1]}
plant b = a
b["x"].push(2)
a["y"] = [3]
drop(a)
drop(b)
```

```text output
{"x": [1], "y": [3]}
{"x": [1, 2]}
```

:::answer
`b` is a copy of `a`, the inner list included. Pushing onto `b["x"]`
changes only `b`'s list, and adding `"y"` to `a` changes only `a`.
:::

**4. Pairs.** Given the pairs `[("plum", 3), ("fig", 12), ("pear", 7)]`
of a fruit and how many are left, print each as `plum: 3`, then the
fruit there is most of.

:::answer
The `for` loop takes each tuple apart, and `max_by` compares the pairs
by their second item:

```plum
plant stock = [("plum", 3), ("fig", 12), ("pear", 7)]
for (fruit, count) in stock {
    drop("{fruit}: {count}")
}
plant (most, _) = stock.max_by((pair) => pair.1) ?? ("none", 0)
drop("most: {most}")
```

```text output
plum: 3
fig: 12
pear: 7
most: fig
```
:::

## What's next

Next, [control flow and match](/docs/learn/control-flow/): loops,
decisions, and matching values against patterns.

The cookbook has recipes for
[grouping, counting and removing duplicates](/docs/cookbook/collections/),
and the specification's [values and memory](/docs/language/values-and-memory/)
section has the exact copying rules.
