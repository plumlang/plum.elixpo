---
title: Tasks and channels
nav: Tasks and channels
metaTitle: Tasks and channels · Learn Plumlang
description: Concurrency in Plumlang. Start tasks with spawn, wait for results, pass values through channels, build worker pools, and handle errors and deadlocks.
lead: Do several things at once with spawn, and let tasks talk through channels. No async, no locks.
---

Most programs spend their time waiting: for a web page, a file, a timer.
While one thing waits, another could run. Plumlang does this with
**tasks**: `spawn` starts a function call as a task, and the program
carries on without waiting for it. Tasks pass values to each other
through **channels**.

There is no `async` and no `await`. A function is written the same way
whether it runs in a task or not, and every library works in both.

## spawn and wait

`spawn f(args)` starts the call and gives back a `Task`. `wait()` gives
its result, waiting for it if it isn't finished yet:

```plum
seed time

branch slow_square(n: int) -> int {
    time.sleep(0.1)
    return n * n
}

plant start = time.clock()
plant tasks = [spawn slow_square(2), spawn slow_square(3), spawn slow_square(4)]

plant total = 0
for t in tasks {
    total += t.wait()
}

plant seconds = time.clock() - start
drop("total", total)
drop("about 0.1 seconds, not 0.3:", seconds < 0.25)
```

```text output
total 29
about 0.1 seconds, not 0.3: good
```

The three calls sleep at the same time, so the whole thing takes about
as long as one of them. `spawn slow_square(2)` is a `Task[int]`, since
`slow_square` gives an `int`; `wait()` gives that `int`.

`done()` asks whether a task has finished, without waiting.

## How tasks take turns

All tasks run on one thread, taking turns. A task runs until it *waits*:
for another task, a channel, a timer, the network or a file. Then the
next task in line runs. Two tasks are never running at the same moment,
so nothing ever needs a lock.

That also means a task that never waits keeps the others from running.
`time.sleep(0)` waits for nothing, just to give the others a turn:

```plum
seed time

branch count(name: str, n: int) {
    for i in 0..n {
        drop("{name} {i}")
        time.sleep(0)
    }
}

plant a = spawn count("a", 3)
plant b = spawn count("b", 2)
drop("started; a done?", a.done())
a.wait()
b.wait()
drop("finished; a done?", a.done())
```

```text output
started; a done? bad
a 0
b 0
a 1
b 1
a 2
finished; a done? good
```

Look at the first line: the tasks haven't run yet when the main program
prints it, because the main program hasn't waited for anything, so
`a.done()` is `bad`. They start when it calls `a.wait()`, and then take
turns at each `time.sleep(0)`.

## Channels

A `Channel[T]` carries values of type `T` from one task to another.
`send` puts a value in, `receive` takes the next one out, waiting for it
if there is none yet, and `close` says no more are coming.
`for x in channel` receives until the channel is closed and empty:

```plum
plant words = Channel[str]()

spawn (() => {
    for w in ["plum", "pear", "fig"] {
        words.send(w)
    }
    words.close()
})()

for w in words {
    drop(w.upper())
}
drop("the channel is closed")
```

```text output
PLUM
PEAR
FIG
the channel is closed
```

`(() => { ... })()` makes a function on the spot and calls it, so
`spawn` can run a few lines without a named function.

After `close`, `receive()` gives what is left, then `none`. Its result is
optional, so `if plant` takes it apart:

```plum
plant ch = Channel[int]()
ch.send(1)
ch.send(2)
ch.close()

while good {
    if plant n = ch.receive() {
        drop("got", n)
    } else {
        drop("closed and empty")
        break
    }
}
```

```text output
got 1
got 2
closed and empty
```

Sending on a closed channel is an error. Close a channel once, from the
side that sends, when it is done sending.

### Capacity

`Channel[T]()` holds any number of values: `send` never waits.
`Channel[T](capacity: n)` holds at most `n`, and a `send` to a full
channel waits until a receiver makes room. That keeps a fast producer
from running far ahead of a slow consumer:

```plum
seed time

plant ch = Channel[int](capacity: 2)

spawn (() => {
    for i in 0..5 {
        drop("send {i}")
        ch.send(i)
    }
    ch.close()
})()

time.sleep(0)
drop("the receiver starts")
for n in ch {
    drop("got {n}")
}
```

```text output
send 0
send 1
send 2
the receiver starts
got 0
got 1
send 3
send 4
got 2
got 3
got 4
```

The producer sends two values, then waits on the third until the receiver
starts taking them.

## Tasks share nothing

A task gets its own copy of the values it is given, as a function call
does: lists, maps and strings are values. Tree objects are shared
references (see [trees](/docs/learn/trees-traits-kinds/)), so two tasks
holding one object could change it under each other. Plumlang doesn't
allow that: giving a tree object to a task is a compile error.

```plum nocheck
tree Basket {
    count: int
}

branch fill(b: Basket) {
    b.count += 1
}

plant basket = Basket(0)
spawn fill(basket)
```

```text
main.plum:10:12: error[E0426]: a task can't be given Basket: tasks don't share objects; give it values, and send results back through a Channel
10 | spawn fill(basket)
   |            ^~~~~~
1 error
```

Give the task the values it needs, and get results back from `wait()` or
through a channel. Then each task's data is its own, and there are no
data races.

## Patterns

### Fan in: many tasks, one channel

Several tasks can send to the same channel. Wait for all of them, then
close it, so the reader knows when to stop:

```plum
seed time

branch check(site: str, delay: float, out: Channel[str]) {
    time.sleep(delay)              # pretend to fetch the site
    out.send("{site}: ok")
}

plant results = Channel[str]()
plant checks = [
    spawn check("garden.example", 0.15, results),
    spawn check("orchard.example", 0.05, results),
    spawn check("meadow.example", 0.1, results),
]
for c in checks {
    c.wait()
}
results.close()

for line in results {
    drop(line)
}
```

```text output
orchard.example: ok
meadow.example: ok
garden.example: ok
```

The results arrive in the order the tasks finish, not the order they
started.

### A pipeline

Each stage is a task that reads one channel and writes the next, and
closes its output when its input runs out. Stages run side by side, each
on the values the one before has finished:

```plum
branch numbers(n: int, out: Channel[int]) {
    for i in 1..=n {
        out.send(i)
    }
    out.close()
}

branch squares(input: Channel[int], out: Channel[int]) {
    for i in input {
        out.send(i * i)
    }
    out.close()
}

plant raw = Channel[int]()
plant squared = Channel[int]()
spawn numbers(5, raw)
spawn squares(raw, squared)

plant total = 0
for s in squared {
    total += s
}
drop("sum of squares:", total)
```

```text output
sum of squares: 55
```

### A worker pool

To limit how many things happen at once, start a fixed number of
workers that take jobs from one channel. Each job goes to whichever
worker is free:

```plum
seed time

branch worker(jobs: Channel[str], results: Channel[str]) -> int {
    plant done = 0
    for word in jobs {
        time.sleep(0.01 * len(word))     # slow work
        results.send("{word} -> {word.upper()}")
        done += 1
    }
    return done
}

plant jobs = Channel[str]()
plant results = Channel[str]()
plant crew = [spawn worker(jobs, results), spawn worker(jobs, results), spawn worker(jobs, results)]

for word in ["plum", "fig", "pear", "apple", "kiwi", "date", "lime"] {
    jobs.send(word)
}
jobs.close()

plant handled = 0
for w in crew {
    handled += w.wait()
}
results.close()

plant lines: list[str] = []
for line in results {
    lines.push(line)
}
drop(lines.sorted().join("\n"))
drop("{handled} jobs, 3 workers")
```

```text output
apple -> APPLE
date -> DATE
fig -> FIG
kiwi -> KIWI
lime -> LIME
pear -> PEAR
plum -> PLUM
7 jobs, 3 workers
```

Closing `jobs` ends each worker's `for` loop once the jobs run out, so
each worker returns how many it did. The results come in whatever order
the work finished; sorting them makes the output the same every run.

## When tasks go wrong

An error in a task ends that task. `wait()` throws it again in the code
that waits, with its message and trace, so it can be caught there:

```plum
branch parse(text: str) -> int => int(text)

plant ok = spawn parse("42")
plant broken = spawn parse("forty")

drop(ok.wait())
try {
    drop(broken.wait())
} catch e: ParseError {
    drop("the task failed:", e.message)
}
```

```text output
42
the task failed: int("forty"): not a whole number
```

An error in a task that nothing waits for isn't lost: it is printed when
the program ends, and the exit code is 1.

```plum fails
seed time

branch boom() -> int {
    throw ValueError("nobody is listening")
}

spawn boom()
time.sleep(0)
drop("main ends")
```

```text output
main ends
error in a task that nothing waited for:
main.plum:4: ValueError: nobody is listening
  in boom, line 4
```

When the program's own code ends, the tasks that are ready to run take
their last turns, each until it ends or waits. Tasks that are still
waiting then, for a timer or a channel, are stopped, so wait for the
ones whose work matters.

### Deadlock

If every task is waiting and nothing can wake any of them, the program
can never go on. Plumlang notices, and stops with an error instead of
hanging:

```plum fails
plant ch = Channel[int]()
drop("waiting for a value nobody sends")
drop(ch.receive())
```

```text output
waiting for a value nobody sends
main.plum: Error: deadlock: every task is waiting (for a channel or another task) and nothing is left to wake them
```

The usual causes are a channel that is never closed, so a `for` loop
over it waits forever, and a full channel with no one receiving.

## Exercises

**1. Word lengths.** Start one task per word in `["plum", "pear",
"blackberry"]` that gives the word's length, then print the lengths in
the order of the words.

:::answer
Keep the tasks in a list, and wait for them in order:

```plum
branch length(word: str) -> int => len(word)

plant words = ["plum", "pear", "blackberry"]
plant tasks: list[Task[int]] = []
for w in words {
    tasks.push(spawn length(w))
}
for i, t in tasks.enumerate() {
    drop(words[i], t.wait())
}
```

```text output
plum 4
pear 4
blackberry 10
```
:::

**2. Evens only.** Add a stage to the pipeline above: between `numbers`
and `squares`, a task `evens` passes on only the even numbers. With
`numbers(10, ...)`, what is the sum of the squares?

:::answer
The new stage reads one channel, writes another, and closes its output
when its input ends, like the others:

```plum
branch numbers(n: int, out: Channel[int]) {
    for i in 1..=n {
        out.send(i)
    }
    out.close()
}

branch evens(input: Channel[int], out: Channel[int]) {
    for i in input {
        if i % 2 == 0 {
            out.send(i)
        }
    }
    out.close()
}

branch squares(input: Channel[int], out: Channel[int]) {
    for i in input {
        out.send(i * i)
    }
    out.close()
}

plant raw = Channel[int]()
plant even = Channel[int]()
plant squared = Channel[int]()
spawn numbers(10, raw)
spawn evens(raw, even)
spawn squares(even, squared)

plant total = 0
for s in squared {
    total += s
}
drop(total)
```

```text output
220
```

4 + 16 + 36 + 64 + 100 is 220.
:::

**3. Find the deadlock.** This program never prints `done`. Why, and
what one line fixes it?

```plum fails
plant ch = Channel[int]()

spawn (() => {
    for i in 0..3 {
        ch.send(i)
    }
})()

plant total = 0
for n in ch {
    total += n
}
drop("done", total)
```

```text output
main.plum: Error: deadlock: every task is waiting (for a channel or another task) and nothing is left to wake them
```

:::answer
The `for` loop receives until the channel is *closed*, and nothing
closes it. After the third value the sending task has ended and the main
program waits for a fourth that will never come. Close the channel after
the loop that sends:

```plum
plant ch = Channel[int]()

spawn (() => {
    for i in 0..3 {
        ch.send(i)
    }
    ch.close()
})()

plant total = 0
for n in ch {
    total += n
}
drop("done", total)
```

```text output
done 3
```
:::

## What's next

Programs are only as good as their checks. The next chapter,
[testing](/docs/learn/testing/), writes tests with `plum test`.

The [Task and Channel](/docs/stdlib/task-methods/) page lists every
method, and the specification's [Tasks and concurrency](/docs/language/tasks-and-concurrency/)
section has the exact rules. The [net.http](/docs/stdlib/net-http/)
server serves each connection in a task of its own.
