---
title: Tasks and channels
nav: Tasks and channels
metaTitle: Tasks and channels · Plumlang cookbook
description: Plumlang recipes for concurrency. Run code concurrently with spawn and wait, handle a task's error, and share work out to a pool of tasks with channels.
lead: Do several things at once with spawn, wait and channels.
---

Tasks take turns on one thread: while one waits (for a timer, the
network, a file, a channel), the others run. No `async` or `await` is
needed. The [tasks chapter](/docs/learn/tasks-and-channels/) of the guide
explains how they work.

## Run code concurrently

`spawn` starts a call as a task and gives a `Task[T]` at once; `wait()`
gives its result. Three calls that each wait 0.1 seconds take about 0.1
seconds in all, not 0.3:

```plum
seed time

branch fetch(name: str, seconds: float) -> str {
    time.sleep(seconds)          # stands in for a network call
    return "{name} done"
}

plant start = time.clock()
plant tasks = [
    spawn fetch("plums", 0.1),
    spawn fetch("pears", 0.1),
    spawn fetch("figs", 0.1),
]
for task in tasks {
    drop(task.wait())
}
drop(time.clock() - start < 0.25)
```

```text output
plums done
pears done
figs done
good
```

Wait for tasks in a `for` loop: `wait()` can't be called inside the
function given to `map` or `filter`. See
[Task and Channel](/docs/stdlib/task-methods/).

## Handle an error from a task

An error a task doesn't catch is kept, and `wait()` throws it, so catch
it where you wait:

```plum
branch water(bed: str) -> int {
    if bed == "" {
        throw ValueError("which bed?")
    }
    return len(bed)
}

plant good_job = spawn water("roses")
plant bad_job = spawn water("")

drop(good_job.wait())
try {
    drop(bad_job.wait())
} catch e: ValueError {
    drop("the task failed: {e.message}")
}
```

```text output
5
the task failed: which bed?
```

An error in a task that nothing waits for is printed when the program
ends, and the program exits with code 1.

## Share work out to a pool of tasks

To limit how many jobs run at once, start a fixed number of tasks that
take jobs from one channel and send results to another. A last task
closes the results once every worker has finished:

```plum
seed time

branch worker(id: int, jobs: Channel[int], results: Channel[str]) {
    for n in jobs {
        time.sleep(0.02 * n)      # some slow work
        results.send("worker {id}: {n} squared is {n * n}")
    }
}

plant jobs = Channel[int]()
plant results = Channel[str]()

plant crew = [
    spawn worker(1, jobs, results),
    spawn worker(2, jobs, results),
    spawn worker(3, jobs, results),
]

for n in 1..=6 {
    jobs.send(n)
}
jobs.close()

spawn (() => {
    for task in crew {
        task.wait()
    }
    results.close()
})()

for line in results {
    drop(line)
}
```

```text output
worker 1: 1 squared is 1
worker 2: 2 squared is 4
worker 3: 3 squared is 9
worker 1: 4 squared is 16
worker 2: 5 squared is 25
worker 3: 6 squared is 36
```

Each worker takes the next job as soon as it is free. A channel made with
a capacity, `Channel[int](capacity: 10)`, makes `send` wait while ten
values are waiting, which keeps a fast producer from running far ahead.

Tasks can't be given tree objects (that's a compile error): send plain
values, lists and maps through channels instead.
