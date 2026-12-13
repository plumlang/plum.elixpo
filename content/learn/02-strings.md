---
title: Strings and formatting
nav: Strings and formatting
metaTitle: Strings and formatting · Learn Plumlang
description: Text in Plumlang. String literals, escapes and raw strings, interpolation, format specifiers for widths and decimals, slicing, the methods of str, and building text.
lead: Text is a str. This chapter covers writing strings, putting values into them, lining them up, and taking them apart.
---

A `str` is a piece of text, in UTF-8, so it can hold any language and any
emoji. Strings are values: they never change once made. Every method that
seems to change one, like `upper()`, gives you a new string instead.

## Writing strings

A string is written in double quotes. A backslash starts an *escape*, for
characters you can't type directly:

| Escape | Means |
|---|---|
| `\n`, `\t`, `\r` | a new line, a tab, a carriage return |
| `\"`, `\\` | a double quote, a backslash |
| `\{`, `\}` | a brace (braces start interpolation) |
| `\u{1F351}` | the character with that code point, in hex |

```plum
drop("Name:\tAda")
drop("She said \"hi\" and left.")
drop("A set looks like \{1, 2\}")
drop("A peach: \u{1F351}")
```

```text output
Name:	Ada
She said "hi" and left.
A set looks like {1, 2}
A peach: 🍑
```

### Raw strings

A string written `r"..."` is *raw*: a backslash is just a backslash, and
braces are just braces. There are no escapes and no interpolation, which
suits Windows paths and regular expressions, which are full of
backslashes:

```plum
drop(r"C:\Users\ada\notes.txt")
drop(r"\d+\.\d+", "\\d+\\.\\d+")
drop(r"{name}")
```

```text output
C:\Users\ada\notes.txt
\d+\.\d+ \d+\.\d+
{name}
```

A raw string can't hold a `"`. For text with quotes in it, like JSON, use
the three-quote form, `r"""..."""`.

### Multi-line strings

Three quotes start a string that spans lines. The line break right after
the opening `"""` is dropped, and so is the indentation of the closing
`"""`, from every line. So the text can be indented with your code:

```plum
branch usage() -> str {
    return """
        Usage: garden [options]
          --water   water every bed
          --list    list the beds
        """
}

drop(usage())
```

```text output
Usage: garden [options]
  --water   water every bed
  --list    list the beds

```

The string ends with a line break, after `list the beds`, which is why
`drop` prints an empty line at the end.

## Interpolation

`{expression}` inside a string is replaced by the expression's value, as
`drop` would print it. Any expression works: a variable, a sum, a method
call, a function call.

```plum
plant name = "Ada"
plant langs = ["Plumlang", "Python"]
drop("{name} has {len(name)} letters")
drop("In capitals: {name.upper()}")
drop("She knows {len(langs)} languages: {langs}")
drop("Next year she is {36 + 1}")
```

```text output
Ada has 3 letters
In capitals: ADA
She knows 2 languages: ["Plumlang", "Python"]
Next year she is 37
```

Interpolation is the way to put a number into text. `"Total: " + 5` is a
compile error, because `+` only joins two strings; the error message
suggests `"Total: {5}"`. If you do need a number as a string on its own,
`str(5)` makes one.

## Format specifiers

After the expression, a `:` starts a *format specifier*, which says how
to write the value:

| Specifier | Means | `{x:...}` with x = | Gives |
|---|---|---|---|
| `.2` | 2 digits after the point | `3.14159` | `3.14` |
| `8` | at least 8 characters, numbers on the right | `42` | `      42` |
| `<8` | at least 8, on the left | `"ab"` | `ab      ` |
| `>8` | at least 8, on the right | `"ab"` | `      ab` |
| `^8` | at least 8, centred | `"ab"` | `   ab   ` |
| `8.2` | a width and decimals together | `3.14159` | `    3.14` |
| `x`, `X`, `b`, `o` | an int in hex, HEX, binary, octal | `255` | `ff` |
| `e` | scientific notation | `1234.5` | `1.234500e+03` |

A fill character can go before `<`, `>` or `^`: `{title:*^20}` centres the
title in stars.

```plum
plant price = 3.14159
drop("[{price:.2}] [{price:8.2}] [{42:6}]")
drop("[{"left":<8}] [{"right":>8}] [{"mid":^9}]")
drop("{255:x} {255:X} {10:b} {8:o}")
drop("{" Menu ":=^20}")
```

```text output
[3.14] [    3.14] [    42]
[left    ] [   right] [   mid   ]
ff FF 1010 10
======= Menu =======
```

Widths are a minimum: a longer value is never cut. A specifier that
doesn't suit the value, such as `{3.5:x}`, is an error when that line
runs (a `ValueError`), so test the lines that format output.

A width or a number of decimals can also come from the program, in
braces of its own: `{name:<{width}}` pads `name` to `width` columns,
whatever `width` holds when the line runs.

```plum
plant names = ["fig", "plum", "quince"]
plant width = names.map((n) => len(n)).max() ?? 0
for name in names {
    drop("[{name:>{width}}]")
}
```

```text output
[   fig]
[  plum]
[quince]
```

To pad with something other than spaces at run time, use the methods
`pad_start(width, fill)` and `pad_end(width, fill)`. They are also the
way to pad with zeros: `"7".pad_start(3, "0")` gives `"007"`.

### A table that lines up

Widths make columns. Here a price list lines up whatever the names and
numbers:

```plum
plant items = {"plum": 1.2, "pear": 0.85, "fig": 12.5}

drop("{"Item":<8}{"Price":>8}")
drop("-".repeat(16))
plant total = 0.0
for name, price in items {
    drop("{name:<8}{price:>8.2}")
    total += price
}
drop("-".repeat(16))
drop("{"Total":<8}{total:>8.2}")
```

```text output
Item       Price
----------------
plum        1.20
pear        0.85
fig        12.50
----------------
Total      14.55
```

## Characters, indexes and slices

A string is a sequence of characters. `len` counts characters, `s[i]` is
the character at index `i` (from 0), and `s[a..b]` is the slice from index
`a` up to, but not including, `b`:

```plum
plant word = "Plumlang"
drop(len(word), word[0], word[4], word[0..4], word[4..len(word)])
for ch in "abc" {
    drop(ch)
}
```

```text output
8 P l Plum lang
a
b
c
```

A character is just a `str` of length 1. An index past the end throws an
`IndexError`, never reads a random character.

Characters are not bytes. `"é"` is one character but two bytes of UTF-8;
`len` counts characters, and `byte_len` counts bytes, which is what
matters when you send text over the network or check a size limit:

```plum
plant city = "Zürich"
drop(len(city), city.byte_len())
```

```text output
6 7
```

Strings can't be changed in place: `word[0] = "p"` is an error. Build a
new string instead, from slices: `"p" + word[1..len(word)]`.

## The methods of str

Strings have methods for the common jobs. A few of them:

```plum
plant line = "  Plums, pears and figs  "
plant text = line.trim()
drop("[{text}]")
drop(text.upper(), text.lower())
drop(text.starts_with("Plums"), text.ends_with("figs"), text.contains("pear"))
drop(text.find("pear"), text.find("kiwi"), text.count("s"))
drop(text.replace(",", "").replace(" and", ""))
drop(text.split(", "), text.split())
```

```text output
[Plums, pears and figs]
PLUMS, PEARS AND FIGS plums, pears and figs
good good good
7 none 3
Plums pears figs
["Plums", "pears and figs"] ["Plums,", "pears", "and", "figs"]
```

- `trim`, `trim_start` and `trim_end` remove whitespace at the ends.
- `find` gives the index of the first match, or `none` if there is none:
  its type is `int?` (see [chapter 7](/docs/learn/optionals-and-errors/)).
- `split(sep)` cuts at every `sep`; `split()` with nothing splits at runs
  of whitespace, which is what you want for words.
- `is_digit`, `is_alpha`, `is_alnum`, `is_space`, `is_upper` and
  `is_lower` ask about every character: `"2026".is_digit()` is `good`.
- `code()` gives a character's code point, and `str.from_code` the
  character of one: `"A".code()` is `65`, and `str.from_code(97)` is
  `"a"`.

`plum stdlib str` prints the full list with signatures, and the
[`str`](/docs/stdlib/str/) page describes each method.

### Comparing strings

`==` compares text exactly. `<` and `>` compare character by character,
by code point, so every capital letter comes before every small one. To
sort words the way people expect, compare them in one case:

```plum
drop("apple" < "banana", "Zebra" < "apple")
drop("Zebra".lower() < "apple".lower())
```

```text output
good good
bad
```

## Building text

To build a string piece by piece, put the pieces in a list and `join` them
at the end. It is clearer than adding strings together in a loop:

```plum
plant parts: list[str] = []
for i in 1..=5 {
    parts.push("{i * i}")
}
drop(parts.join(", "))
drop(parts.join(""))
```

```text output
1, 4, 9, 16, 25
1491625
```

`join` works on a `list[str]`; a list of numbers needs turning into text
first, with `map`: `numbers.map((n) => "{n}").join(", ")`. You'll meet
`map` in the [next chapter](/docs/learn/collections/).

## Exercises

**1. Initials.** Turn `"grace brewster murray hopper"` into `"G.B.M.H."`.

:::answer
`split()` gives the words, and each word's first character, in capitals,
goes into the result.

```plum
plant name = "grace brewster murray hopper"
plant initials = ""
for word in name.split() {
    initials += word[0].upper() + "."
}
drop(initials)
```

```text output
G.B.M.H.
```
:::

**2. Palindromes.** Write a loop that prints which of these read the same
backwards, ignoring spaces and case: `"Never odd or even"`, `"plum"`,
`"Was it a car or a cat I saw"`.

:::answer
Take the spaces out and make everything small, then compare the text with
its `reverse()`.

```plum
plant phrases = ["Never odd or even", "plum", "Was it a car or a cat I saw"]
for phrase in phrases {
    plant letters = phrase.replace(" ", "").lower()
    drop("{phrase}: {letters == letters.reverse()}")
}
```

```text output
Never odd or even: good
plum: bad
Was it a car or a cat I saw: good
```
:::

**3. A receipt.** Print this receipt from the map
`{"Coffee": 3.5, "Plum cake": 4.25, "Water": 1.0}`, with the names on the
left in 12 columns and the prices on the right in 7, with 2 decimals.

```text
Coffee         3.50
Plum cake      4.25
Water          1.00
===================
Total          8.75
```

:::answer
```plum
plant order = {"Coffee": 3.5, "Plum cake": 4.25, "Water": 1.0}
plant total = 0.0
for item, price in order {
    drop("{item:<12}{price:>7.2}")
    total += price
}
drop("=".repeat(19))
drop("{"Total":<12}{total:>7.2}")
```

```text output
Coffee         3.50
Plum cake      4.25
Water          1.00
===================
Total          8.75
```
:::

## What's next

Next, [collections](/docs/learn/collections/): lists, maps and sets, and
what it means that they are values.

The cookbook has recipes for text, like
[formatting a table of numbers](/docs/cookbook/text/), and the
[`str`](/docs/stdlib/str/) and [`utf8`](/docs/stdlib/utf8/) pages cover
every method.
