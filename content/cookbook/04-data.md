---
title: CSV, JSON and TOML
nav: CSV, JSON and TOML
metaTitle: CSV, JSON and TOML · Plumlang cookbook
description: Plumlang recipes for data files. Read a CSV and sum a column, write CSV, parse and build JSON, turn objects into JSON and read a TOML config file.
lead: Read and write the common data formats with csv, json and toml.
---

The programs on this page read small files shown just above them. Save
the file next to the program to try it.

## Read a CSV and sum a column

`csv.parse_records` reads the first row as the header and gives a map
for each row after it. Every field is text, so turn it into a number with
`float` or `int`.

```text file=sales.csv
item,price,count
plums,3.50,12
"pears, red",12.25,3
figs,0.80,140
```

```plum
seed csv
seed fs

plant total = 0.0
plant units = 0
for row in csv.parse_records(fs.read("sales.csv")) {
    plant price = float(row["price"])
    plant count = int(row["count"])
    total += price * count
    units += count
    drop("{row["item"]:<12} {price * count:8.2}")
}
drop("{units} units, {total:.2} in all")
```

```text output
plums           42.00
pears, red      36.75
figs           112.00
155 units, 190.75 in all
```

Quoted fields, like `"pears, red"`, keep their commas. For rows without a
header, `csv.parse` gives a `list[list[str]]`. See [csv](/docs/stdlib/csv/).

## Write a CSV file

`csv.stringify` takes rows of text and quotes a field only when it must:

```plum
seed csv
seed fs

plant rows = [["name", "note"]]
rows.push(["Ada", "likes plums"])
rows.push(["Grace", "says \"hi\", twice"])

fs.write("people.csv", csv.stringify(rows))
drop(fs.read("people.csv"))
fs.remove("people.csv")
```

```text output
name,note
Ada,likes plums
Grace,"says ""hi"", twice"

```

Each row ends with `\n`, so the file ends with a line break. Give a
separator to write tab-separated values: `csv.stringify(rows, "\t")`.

## Parse JSON from a file

`json.parse` gives a `Json` value. Its methods ([json.value](/docs/stdlib/json-value/))
never fail: a missing member is `null`, and `str()`, `int()` and the
others give `none` when the value isn't that type, so `??` supplies a
default.

```json file=garden.json
{
  "name": "Back garden",
  "beds": [
    {"plant": "plum", "count": 3},
    {"plant": "fig", "count": 1},
    {"plant": "pear"}
  ]
}
```

```plum
seed fs
seed json

plant data = json.parse(fs.read("garden.json"))
drop(data.get("name").str() ?? "(no name)")

for bed in data.get("beds").list() ?? [] {
    plant name = bed.get("plant").str() ?? "?"
    plant count = bed.get("count").int() ?? 0
    drop("{name}: {count}")
}

drop(data.get("owner").get("email").str() ?? "no owner")
```

```text output
Back garden
plum: 3
fig: 1
pear: 0
no owner
```

Text that isn't JSON throws a `ParseError` that says where:
`json.parse: line 1, column 7: expected a value, found the end`. To write
JSON inside a Plumlang string, use a raw string, which has no
interpolation and no escapes: `json.parse(r"""{"name": "Ada"}""")`.

## Build and print JSON

A list or map literal whose type is `Json` may mix types. `stringify`
writes it on one line, or indented:

```plum
seed json

plant reply: Json = {
    "name": "plum",
    "ripe": good,
    "price": 3.5,
    "tags": ["fruit", "purple"],
    "note": none,
}
drop(json.stringify(reply))
drop(json.stringify(reply, indent: 2))
```

```text output
{"name":"plum","ripe":true,"price":3.5,"tags":["fruit","purple"],"note":null}
{
  "name": "plum",
  "ripe": true,
  "price": 3.5,
  "tags": [
    "fruit",
    "purple"
  ],
  "note": null
}
```

See [json](/docs/stdlib/json/) for how each Plumlang type is written.

## Turn objects into JSON and back

`json.stringify` writes a tree object as an object of its fields. Going
back, build the object from the parsed values yourself:

```plum
seed json

tree Plant {
    name: str
    height_cm: int
    tags: list[str] = []
}

plant plum = Plant("plum", 240, ["fruit"])
plant text = json.stringify(plum)
drop(text)

branch plant_from(value: Json) -> Plant {
    plant p = Plant(value.get("name").str() ?? "", value.get("height_cm").int() ?? 0)
    for tag in value.get("tags").list() ?? [] {
        p.tags.push(tag.str() ?? "")
    }
    return p
}

plant copy = plant_from(json.parse(text))
drop(copy.name, copy.height_cm, copy.tags)
```

```text output
{"name":"plum","height_cm":240,"tags":["fruit"]}
plum 240 ["fruit"]
```

A function like `plant_from` is also the place to check the input and
throw a `ValueError` when something required is missing.

## Read a TOML config file

`toml.parse` gives the same `Json` values as `json.parse`: tables are
objects.

```toml file=app.toml
title = "Garden log"

[server]
host = "127.0.0.1"
port = 8080

[features]
enabled = ["log", "photos"]
```

```plum
seed fs
seed toml

plant config = toml.parse(fs.read("app.toml"))
plant server = config.get("server")

drop(config.get("title").str() ?? "untitled")
drop("{server.get("host").str() ?? "0.0.0.0"}:{server.get("port").int() ?? 80}")
drop(config.get("features").get("enabled").len(), "features")
drop(config.get("debug").bool() ?? bad)
```

```text output
Garden log
127.0.0.1:8080
2 features
bad
```

`toml.stringify` writes a map back as TOML. See [toml](/docs/stdlib/toml/).
