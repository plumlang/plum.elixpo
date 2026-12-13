---
title: Lists and maps
nav: Lists and maps
metaTitle: Lists and maps · Plumlang cookbook
description: Plumlang recipes for collections. Sort objects by a field, group items into a map, and remove duplicates while keeping their order.
lead: Sort, group and deduplicate lists, maps and sets.
---

List, map and set methods need no `seed`. The
[language on one page](/docs/reference/#collections) lists them all.

## Sort a list of objects by a field

`sorted_by` takes a function that picks the key to sort on. Put a `-` in
front of a number to sort from largest to smallest.

```plum
tree Person {
    name: str
    age: int

    branch to_str() -> str => "{self.name} ({self.age})"
}

plant people = [Person("Grace", 45), Person("Ada", 36), Person("Linus", 28), Person("Alan", 41)]

drop(people.sorted_by((p) => p.age))
drop(people.sorted_by((p) => p.name))
drop(people.max_by((p) => p.age))
```

```text output
[Linus (28), Ada (36), Alan (41), Grace (45)]
[Ada (36), Alan (41), Grace (45), Linus (28)]
Grace (45)
```

`max_by` gives the item with the largest key, here the oldest person (a
`Person?`, `none` for an empty list); `min_by` the smallest.
`sorted_by` gives a new list and leaves `people` as it was. The sort is
stable: items with equal keys keep their order. A tree with a
`compare(other) -> int` method can use plain `sorted()` and `sort()`.

## Group items into a map

Take the group's list out of the map (or a new, empty one), add to it,
and put it back:

```plum
plant fruits = ["plum", "pear", "fig", "peach", "apple", "pear"]

plant by_letter: map[str, list[str]] = {:}
for fruit in fruits {
    plant letter = fruit[0]
    plant group = by_letter.get(letter) ?? []
    group.push(fruit)
    by_letter[letter] = group
}

for letter, group in by_letter {
    drop(letter, group)
}
```

```text output
p ["plum", "pear", "peach", "pear"]
f ["fig"]
a ["apple"]
```

The put-back is needed because lists are values: `group` is a copy, and
changing it doesn't change the list inside the map. To count instead of
collect, see [count how often each word appears](/docs/cookbook/text/#count-how-often-each-word-appears).

## Remove duplicates, keeping the order

A set keeps each value once, in the order it was first added. Turn it back
into a list with a loop:

```plum
plant visits = ["ada", "grace", "ada", "linus", "grace", "ada"]

plant seen = set(visits)
drop(seen, len(seen))

plant unique: list[str] = []
for name in seen {
    unique.push(name)
}
drop(unique)
```

```text output
set(["ada", "grace", "linus"]) 3
["ada", "grace", "linus"]
```

`x in seen` (or `seen.contains(x)`) is a fast way to ask whether a value
has been seen.
