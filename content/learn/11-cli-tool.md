---
title: Building a command-line tool
nav: A command-line tool
metaTitle: Build a command-line tool · Learn Plumlang
description: Build a real command-line program in Plumlang. A to-do list kept in a JSON file, with subcommands, flags, error messages, exit codes and tests.
lead: A to-do list for the terminal, from the first argument to its tests.
---

This chapter builds a small, complete program: `todo`, a to-do list you
use from the terminal. It keeps its tasks in a JSON file, and it uses most
of what the earlier chapters covered: trees, lists, optionals, errors,
modules and tests. When it's done, it works like this:

```text
$ plum run todo.plum add Water the plums
added task 1
$ plum run todo.plum list
  1. [ ] Water the plums
$ plum run todo.plum done 1
done: Water the plums
```

## Command-line arguments

`os.args()` gives the words typed after the program's file name, as a
list of strings. The shell splits them at spaces, unless they are in
quotes. A program that shows what it got:

```plum file=args.plum
seed os

plant args = os.args()
drop(len(args), "arguments:")
for i, arg in args.enumerate() {
    drop("  {i}: {arg}")
}
```

```console
$ plum run args.plum add "Buy soil" --file garden.json
4 arguments:
  0: add
  1: Buy soil
  2: --file
  3: garden.json
```

The arguments are plain text. Turning them into commands, numbers and
options is up to the program, and that is most of what a command-line
tool does.

## The plan

`todo` takes a command and what the command needs:

| Command | What it does |
|---|---|
| `todo add TEXT...` | adds a task; the words are joined into one text |
| `todo list` | shows every task with its number, and `[x]` when done |
| `todo done N` | marks task N as done |

and one option, `--file PATH`, to keep the tasks somewhere other than
`todo.json`. It is two files: a module that knows about tasks and the
file they live in, and the program that reads the arguments.

## The tasks module

A task is a tree with a text and whether it's done. `load` reads the file
with `json.parse` and turns each JSON object back into a `Task`; `save`
does the reverse with `json.stringify`.

```plum file=todos.plum
## Tasks: a to-do list, kept in a JSON file.

seed fs
seed json

tree Task {
    text: str
    done: bool = bad
}

## The tasks stored in the file at `path`; none yet if there is no file.
branch load(path: str) -> list[Task] {
    plant tasks: list[Task] = []
    if not fs.exists(path) {
        return tasks
    }
    for item in json.parse(fs.read(path)).list() ?? [] {
        plant text = item.get("text").str() ?? ""
        tasks.push(Task(text, item.get("done").bool() ?? bad))
    }
    return tasks
}

branch save(path: str, tasks: list[Task]) {
    plant items: list[Json] = []
    for t in tasks {
        items.push({"text": t.text, "done": t.done})
    }
    fs.write(path, json.stringify(items, indent: 2) + "\n")
}

## One line of `todo list`: its number, a box, and the text.
branch show(number: int, t: Task) -> str {
    plant box = if t.done { "[x]" } else { "[ ]" }
    return "{number:>3}. {box} {t.text}"
}
```

A few things to notice:

- A missing file is not an error here: it means there are no tasks yet.
- `json.parse(...).list() ?? []` reads the file's top-level list, or
  nothing if the file holds something else. Each `item.get("text").str()`
  is a `str?`, so a damaged entry gives an empty text instead of a crash.
  (A file that isn't JSON at all still throws a `ParseError`, which is
  the right thing: the user should hear about it.)
- `save` builds a `list[Json]` of plain maps, so the file holds exactly the
  two fields, indented two spaces so a person can read it.
- `{number:>3}` right-aligns the number in three columns, so the list lines
  up past task 9.

## The program

The program reads the options first, then the command. Options can come
anywhere, so it walks the arguments with an index, and keeps the words
that aren't options:

```plum file=todo.plum
seed io
seed os
seed ./todos

root USAGE = """
    usage: todo [--file PATH] COMMAND
      add TEXT...   add a task
      list          show the tasks
      done N        mark task N as done
    """

## Print a message on standard error and stop with exit code 2.
branch fail(message: str) {
    io.write_err("todo: {message}\n")
    exit(2)
}

plant file = "todo.json"
plant words: list[str] = []
plant args = os.args()
plant i = 0
while i < len(args) {
    plant arg = args[i]
    if arg == "--file" {
        if i + 1 >= len(args) {
            fail("--file needs a path")
        }
        file = args[i + 1]
        i += 2
        continue
    }
    if arg == "--help" or arg == "-h" {
        io.write(USAGE)
        exit(0)
    }
    if arg.starts_with("--") {
        fail("unknown option {arg}")
    }
    words.push(arg)
    i += 1
}

if len(words) == 0 {
    io.write_err(USAGE)
    exit(2)
}

plant tasks = todos.load(file)
plant command = words[0]
plant rest = words[1..len(words)]

match command {
    "add" => {
        if len(rest) == 0 {
            fail("add needs the text of a task")
        }
        tasks.push(todos.Task(rest.join(" ")))
        todos.save(file, tasks)
        drop("added task {len(tasks)}")
    }
    "list" => {
        if len(tasks) == 0 {
            drop("nothing to do")
        }
        for n, t in tasks.enumerate() {
            drop(todos.show(n + 1, t))
        }
    }
    "done" => {
        plant n = try int(rest.join("")) ?? 0
        if n < 1 or n > len(tasks) {
            fail("no task {rest.join(" ")}; there are {len(tasks)}")
        }
        tasks[n - 1].done = good
        todos.save(file, tasks)
        drop("done: {tasks[n - 1].text}")
    }
    else => fail("unknown command {command}")
}
```

- `words[1..len(words)]` is a slice: everything after the command.
- `try int(...) ?? 0` turns text that isn't a number into 0, which the
  range check right after rejects, so `todo done abc` and `todo done 99`
  get the same clear message.
- `tasks[n - 1].done = good` changes the task in the list. Tasks are tree
  objects, which are shared, not copied, so the list sees the change.
- `match` on a string picks the command; `else` catches the rest.

## Trying it

```console
$ plum run todo.plum list
nothing to do
$ plum run todo.plum add Water the plums
added task 1
$ plum run todo.plum add "Buy soil" --file todo.json
added task 2
$ plum run todo.plum done 1
done: Water the plums
$ plum run todo.plum list
  1. [x] Water the plums
  2. [ ] Buy soil
```

The file is plain JSON, easy to read or edit by hand:

```json
[
  {
    "text": "Water the plums",
    "done": true
  },
  {
    "text": "Buy soil",
    "done": false
  }
]
```

## Errors and exit codes

A command-line tool talks to two audiences: the person at the terminal,
and the scripts that run it. For both, a mistake should:

- print a short message that says what was wrong, on **standard error**
  (`io.write_err`), so it isn't mixed into output that a script reads;
- end with a **non-zero exit code**, so a script knows it failed.

That is what `fail` does. By convention, exit code 1 means "it failed"
and 2 means "it was used wrongly". An uncaught error, like a `ParseError`
from a damaged file, also ends the program with exit code 1, after
printing the error and where it happened.

```console
$ plum run todo.plum done 9
todo: no task 9; there are 2
$ plum run todo.plum --verbose list
todo: unknown option --verbose
$ plum run todo.plum
usage: todo [--file PATH] COMMAND
  add TEXT...   add a task
  list          show the tasks
  done N        mark task N as done
```

In a shell, `echo $?` right after a command shows its exit code: `2` for
each of these.

The compiler knows that `exit` never comes back: it can even stand
where a value is expected, as in `os.env("TODO_FILE") ?? exit(2)`. It
doesn't know that about `fail`, which returns nothing as far as the
compiler is concerned. So in `"add"`, the code after `fail(...)` must
still make sense on its own, which it does: the program has already
ended by then.

## Reading standard input

Tools are often joined with pipes: `cat list.txt | plum run todo.plum
import`. `io.read_all()` gives everything on standard input as one
string, and `io.read_line()` one line at a time, `none` at the end:

```plum norun
seed io

plant count = 0
while good {
    plant line = io.read_line()
    if line == none {
        break
    }
    count += 1
}
drop("{count} lines")
```

`ask("prompt")` prints a prompt and reads one line, for questions to a
person.

## Testing the module

The tasks module has no input or output of its own, apart from the file,
so it's easy to test. The round trip through a file is the important
part:

```plum file=todos_test.plum
seed fs
seed path
seed ./todos

plant file = path.join([fs.temp_dir(), "todos-test.json"])

branch test_no_file_means_no_tasks() {
    assert(len(todos.load("no-such-file.json")) == 0)
}

branch test_save_and_load() {
    try {
        todos.save(file, [todos.Task("a"), todos.Task("b", done: good)])
        plant back = todos.load(file)
        assert(len(back) == 2, "loaded {len(back)} tasks")
        assert(back[0].text == "a" and not back[0].done)
        assert(back[1].text == "b" and back[1].done)
    } finally {
        fs.remove(file)
    }
}

branch test_show() {
    plant line = todos.show(12, todos.Task("Prune", done: good))
    assert(line == " 12. [x] Prune", "got '{line}'")
}
```

```console
$ plum test todos_test.plum
todos_test.plum
  ok   test_no_file_means_no_tasks
  ok   test_save_and_load
  ok   test_show

3 passed, 0 failed
```

Keeping the logic in a module and the argument handling in a thin program
is what makes this possible. The program itself is best tried by hand, or
by a script that runs it and checks its output.

## Making it a package

A folder with a `plum.toml` is a package, and `plum run .` runs its
`entry` file:

```toml file=plum.toml
[package]
name = "todo"
version = "0.1.0"
entry = "todo.plum"
```

```console
$ plum run . list
  1. [x] Water the plums
  2. [ ] Buy soil
```

`plum new todo` sets up the same thing from scratch, with the code in
`src/`, a test, and a CI workflow. [Chapter 8](/docs/learn/modules-and-packages/)
covers packages and Orchard.

## Exercises

**1. A word counter.** Write `count.plum`, which prints the lines, words
and characters of each file named on the command line, like the Unix `wc`.
Print `count: no file NAME` on standard error and exit with 1 when a file
doesn't exist.

:::answer
`str.lines()`, `str.split()` (with no separator it splits at any
whitespace) and `len` do the counting:

```text file=poem.txt
Roses are red,
Plums are purple.
```

```plum file=count.plum
seed fs
seed io
seed os

for name in os.args() {
    if not fs.exists(name) {
        io.write_err("count: no file {name}\n")
        exit(1)
    }
    plant text = fs.read(name)
    drop("{len(text.lines()):>5} {len(text.split()):>5} {len(text):>5}  {name}")
}
```

```console
$ plum run count.plum poem.txt
    2     6    33  poem.txt
$ plum run count.plum poem.txt missing.txt
    2     6    33  poem.txt
count: no file missing.txt
```
:::

**2. Clearing done tasks.** Add a `clear` command that removes every task
that is done. Write the part that does the work as a function in
`todos.plum`, `branch clear(tasks: list[Task]) -> list[Task]`, and try it.

:::answer
`filter` keeps the tasks for which the function gives `good`. The
function goes in `todos.plum`; here it is tried on its own:

```plum
seed ./todos { Task, show }

branch clear(tasks: list[Task]) -> list[Task] => tasks.filter((t) => not t.done)

plant tasks = [Task("Water the plums", done: good), Task("Buy soil"), Task("Rake", done: good)]
for n, t in clear(tasks).enumerate() {
    drop(show(n + 1, t))
}
```

```text output
  1. [ ] Buy soil
```

The command in `todo.plum` is one more `match` arm:

```plum nocheck
"clear" => {
    plant left = todos.clear(tasks)
    todos.save(file, left)
    drop("removed {len(tasks) - len(left)} done tasks")
}
```
:::

**3. Several at once.** Make `todo done 1 3 4` mark several tasks. Write
`branch task_numbers(words: list[str], count: int) -> list[int]`, which
throws a `ValueError` for a word that isn't a task number.

:::answer
`int(word)` throws a `ParseError` for text that isn't a number; catching
it and throwing a `ValueError` with a better message keeps one kind of
error for the caller to handle:

```plum
branch task_numbers(words: list[str], count: int) -> list[int] {
    plant numbers: list[int] = []
    for word in words {
        plant n = try int(word) ?? 0
        if n < 1 or n > count {
            throw ValueError("no task {word}; there are {count}")
        }
        numbers.push(n)
    }
    return numbers
}

drop(task_numbers(["1", "3", "4"], 4))
try {
    task_numbers(["2", "x"], 4)
} catch e: ValueError {
    drop(e.message)
}
```

```text output
[1, 3, 4]
no task x; there are 4
```

In the `"done"` arm, the program catches the `ValueError` and passes its
message to `fail`.
:::

## What's next

Next, the same ideas behind an HTTP API:
[building a web service](/docs/learn/web-service/).

- [`os`](/docs/stdlib/os/), [`io`](/docs/stdlib/io/),
  [`fs`](/docs/stdlib/fs/) and [`json`](/docs/stdlib/json/) document what
  this chapter used.
- The [cookbook](/docs/cookbook/) has short recipes for files, arguments
  and JSON.
