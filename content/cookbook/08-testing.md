---
title: Tests and CI
nav: Tests and CI
metaTitle: Tests and CI · Plumlang cookbook
description: Plumlang recipes for testing. Write a test with plum test, check that code throws, run some of the tests, and run them on GitHub Actions with setup-plum.
lead: Test your code with plum test, locally and in CI.
---

`plum test` runs every `test_` function in every `*_test.plum` file
under the current directory. The [testing chapter](/docs/learn/testing/)
of the guide and the [plum test](/docs/tools/test/) page cover the rest.

## Write a test

Put the code in one file and its tests in a file next to it whose name
ends in `_test.plum`:

```plum file=prices.plum
## The price of `count` items, with 10% off from 10 items.
branch total(price: float, count: int) -> float {
    plant sum = price * count
    if count >= 10 {
        return sum * 0.9
    }
    return sum
}
```

```plum file=prices_test.plum
seed ./prices

branch test_small_orders_pay_full_price() {
    assert(prices.total(2.0, 3) == 6.0)
}

branch test_ten_items_get_a_discount() {
    plant got = prices.total(1.0, 10)
    assert(got == 9.0, "got {got}")
}
```

```console
$ plum test
prices_test.plum
  ok   test_small_orders_pay_full_price
  ok   test_ten_items_get_a_discount

2 passed, 0 failed
```

A test passes when it returns. `assert(condition, message)` throws an
`AssertError` when the condition is `bad`; a message that shows the
values, like `"got {got}"`, makes a failure easy to read: the report
shows the file, the line and the message, and `plum test` exits with
code 1. `plum test --filter discount` runs only the tests whose names
contain `discount`.

## Test that code throws

`test.throws` runs a function and gives back the error it threw; `is`
checks which kind it is. If nothing is thrown, the test fails.

```plum file=stock.plum
branch take(stock: int, n: int) -> int {
    if n > stock {
        throw ValueError("only {stock} left")
    }
    return stock - n
}
```

```plum file=stock_test.plum
seed test
seed ./stock

branch test_taking_too_many_fails() {
    plant e = test.throws(() => {
        stock.take(2, 5)
    })
    assert(e is ValueError, "got a {type_of(e)}")
    assert(e.message == "only 2 left", e.message)
}
```

```console
$ plum test stock_test.plum
stock_test.plum
  ok   test_taking_too_many_fails

1 passed, 0 failed
```

`plum test FILE` runs one file. See [test](/docs/stdlib/test/).

## Run tests in CI

On GitHub Actions, [setup-plum](https://github.com/plumlang/setup-plum)
installs `plum`. Save this as `.github/workflows/ci.yml`:

```yaml
name: ci
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: plumlang/setup-plum@v1
        with:
          version: "2.4"
      - run: plum check .
      - run: plum fmt --check .
      - run: plum test
```

`plum new` writes a workflow like this one, on Linux, macOS and Windows, for every new project. Leave
out `version` to use the latest release; a version like `"2.4"` keeps
CI on one line of releases.
