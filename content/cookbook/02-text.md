---
title: Text
nav: Text
metaTitle: Text · Plumlang cookbook
description: Plumlang recipes for text. Split, join and replace, count words, format a table of numbers and turn text into numbers safely.
lead: Split, count, format and convert strings.
---

String methods need no `seed`: they are always there. `plum stdlib str`
lists them all, and the [str](/docs/stdlib/str/) page explains each one.

## Split, join and replace text

`split()` with no separator splits at runs of whitespace; with one, at
exactly that text. `join` is a method of the list.

```plum
plant line = "plum,  pear , fig"

plant parts = line.split(",")
drop(parts)

plant names: list[str] = []
for part in parts {
    names.push(part.trim())
}
drop(names.join(" | "))

drop("one two   three".split())
drop(line.replace(" ", ""))
drop("banana".count("an"), "banana".find("n") ?? -1, "banana".contains("nan"))
```

```text output
["plum", "  pear ", " fig"]
plum | pear | fig
["one", "two", "three"]
plum,pear,fig
2 2 good
```

`find` gives an `int?`: `none` when the text isn't there, so `??` picks
what to use then.

## Count how often each word appears

Count into a `map[str, int]`. `counts.get(word) ?? 0` is 0 for a word
not seen yet. Then sort the keys by their counts, biggest first.

```plum
plant text = "the plum and the pear and the fig"

plant counts: map[str, int] = {:}
for word in text.split() {
    counts[word] = (counts.get(word) ?? 0) + 1
}
drop(counts)

for word in counts.keys().sorted_by((w) => -counts[w]) {
    drop("{word:<5} {counts[word]}")
}
```

```text output
{"the": 3, "plum": 1, "and": 2, "pear": 1, "fig": 1}
the   3
and   2
plum  1
pear  1
fig   1
```

`sorted_by` is stable: words with the same count keep the order they were
first seen in.

## Format a table of numbers

After the `:` in `{...}`, a number is a width, `.2` keeps two digits
after the point, and `<` or `>` aligns left or right. Numbers align right
by default, text left.

```plum
plant rows = [("plums", 3.5, 12), ("pears", 12.25, 3), ("figs", 0.8, 140)]

drop("{"item":<8}{"price":>8}{"count":>7}{"total":>9}")
drop("-".repeat(32))
plant sum = 0.0
for (item, price, count) in rows {
    plant total = price * count
    sum += total
    drop("{item:<8}{price:8.2}{count:7}{total:9.2}")
}
drop("{"":<23}{sum:9.2}")
```

```text output
item       price  count    total
--------------------------------
plums       3.50     12    42.00
pears      12.25      3    36.75
figs        0.80    140   112.00
                          190.75
```

Each row is a tuple, which the `for` loop takes apart. A width can also
come from a variable, in braces of its own, so a column can be as wide
as its longest item:

```plum
plant names = ["fig", "plum", "quince"]
plant width = names.map((n) => len(n)).max() ?? 0
for name in names {
    drop("{name:<{width}} |")
}
```

```text output
fig    |
plum   |
quince |
```

`pad_start(width, fill)` and `pad_end` do the same with any fill
character: `"7".pad_start(3, "0")` is `"007"`.

## Turn text into a number safely

`int(text)` and `float(text)` throw a `ParseError` when the text isn't a
number. `try` in front of them turns the error into `none`, and `??`
supplies a default.

```plum
for text in ["42", " 7 ", "4.5", "abc"] {
    plant n = try int(text.trim()) ?? -1
    drop("[{text}] -> {n}")
}

try {
    plant n = int("12x")
    drop(n)
} catch e: ParseError {
    drop(e.message)
}
```

```text output
[42] -> 42
[ 7 ] -> 7
[4.5] -> -1
[abc] -> -1
int("12x"): not a whole number
```

`int` doesn't skip spaces, so trim the text first.
