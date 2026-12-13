---
title: Building a web service
nav: A web service
metaTitle: Build a JSON API with net.http · Learn Plumlang
description: Build a small JSON API in Plumlang with net.http. Routes with parameters, query strings, JSON bodies, validation, middleware, a data file and tests.
lead: A notes API over HTTP, with checks, errors, a data file and tests.
---

This chapter builds a small web service: an HTTP API for notes. Clients
send and receive JSON. It covers what a real service needs beyond "hello":
reading JSON bodies, checking them, answering with the right status codes,
a middleware that guards writes with a key, keeping data in a file, and
testing all of it without opening a browser.

Everything comes from the standard library's [`net.http`](/docs/stdlib/net-http/)
module, so there is nothing to install.

## The API

| Request | Answer |
|---|---|
| `GET /notes` | every note, as a JSON list |
| `GET /notes?tag=garden` | the notes with that tag |
| `GET /notes/ID` | one note, or 404 |
| `POST /notes` with `{"text": "...", "tags": [...]}` | the new note, with its `id`: 201 |
| `DELETE /notes/ID` | 204 when it's gone, or 404 |

A request that writes (`POST`, `DELETE`) must carry the API key in an
`x-api-key` header, or it gets a 401. A body that isn't right gets a 400
with a message. Every error is JSON too: `{"error": "..."}`.

The code is in three files: `store.plum` keeps the notes, `api.plum`
answers requests, and `main.plum` starts the server.

## Storing the notes

A note is a tree with an `id`, a `text` and its `tags`. The `Store` holds
the notes in a list and writes them to a JSON file after every change, so
they survive a restart.

```plum file=store.plum
## Notes, kept in a JSON file.

seed fs
seed json

tree Note {
    id: int
    text: str
    tags: list[str] = []
}

tree Store {
    path: str
    notes: list[Note] = []
    next_id: int = 1

    ## Read the notes saved in the file, if there is one.
    branch load() {
        if not fs.exists(self.path) {
            return
        }
        for item in json.parse(fs.read(self.path)).list() ?? [] {
            plant tags: list[str] = []
            for tag in item.get("tags").list() ?? [] {
                tags.push(tag.str() ?? "")
            }
            plant note = Note(item.get("id").int() ?? 0, item.get("text").str() ?? "", tags)
            self.notes.push(note)
            if note.id >= self.next_id {
                self.next_id = note.id + 1
            }
        }
    }

    branch save() {
        fs.write(self.path, json.stringify(self.notes, indent: 2) + "\n")
    }

    branch find(id: int) -> Note? {
        for note in self.notes {
            if note.id == id {
                return note
            }
        }
        return none
    }

    branch add(text: str, tags: list[str]) -> Note {
        plant note = Note(self.next_id, text, tags)
        self.next_id += 1
        self.notes.push(note)
        self.save()
        return note
    }

    branch remove(id: int) -> bool {
        for i, note in self.notes.enumerate() {
            if note.id == id {
                self.notes.remove_at(i)
                self.save()
                return good
            }
        }
        return bad
    }
}
```

- `json.stringify(self.notes, indent: 2)` writes tree objects as JSON
  objects of their fields, so `save` is one line. Reading them back takes
  more work, because a file could hold anything: each field is read with
  `get` and converted with `int()`, `str()` or `list()`, each with a
  default.
- `find` returns a `Note?`: either the note or `none`. The caller has to
  decide what a missing note means.
- `next_id` starts past the highest id in the file, so ids are never
  reused.

Writing the whole file after each change is simple and safe enough for a
small service. A busy one would want a database.

## Answering requests

`api.plum` makes the server. It is a function, `make_app`, that takes the
store and the key and returns the server with its routes, without starting
it. The program, the tests and the try-out below each make one.

```plum file=api.plum
## The notes API: routes, checks and JSON answers.

seed net.http
seed ./store { Note, Store }

## What's wrong with a request, for a 400 answer.
tree BadInput : Error {}

## The text and tags in a request's JSON body.
branch read_note(req: http.Request) -> (str, list[str]) {
    plant body: Json = try req.json() ?? none
    if body.type_name() != "object" {
        throw BadInput("the body must be a JSON object")
    }
    plant text = (body.get("text").str() ?? "").trim()
    if text == "" {
        throw BadInput("text must be a string that isn't empty")
    }
    plant tags: list[str] = []
    for tag in body.get("tags").list() ?? [] {
        plant name = tag.str() ?? ""
        if name == "" {
            throw BadInput("tags must be strings")
        }
        tags.push(name)
    }
    return (text, tags)
}

branch error(status: int, message: str) -> http.Response => http.json({"error": message}, status: status)

branch make_app(notes: Store, api_key: str) -> http.Server {
    plant app = http.server()

    # Anything but GET needs the key.
    app.use((req, next) => {
        if req.method != "GET" and req.header("x-api-key") != api_key {
            return error(401, "send the API key in an x-api-key header")
        }
        return next(req)
    })

    app.get("/notes", (req) => {
        plant tag = req.query.get("tag") ?? ""
        plant found: list[Note] = []
        for note in notes.notes {
            if tag == "" or tag in note.tags {
                found.push(note)
            }
        }
        return http.json(found)
    })

    app.get("/notes/:id", (req) => {
        plant id = try int(req.params["id"]) ?? 0
        if plant note = notes.find(id) {
            return http.json(note)
        }
        return error(404, "no note {req.params["id"]}")
    })

    app.post("/notes", (req) => {
        try {
            plant (text, tags) = read_note(req)
            return http.json(notes.add(text, tags), status: 201)
        } catch e: BadInput {
            return error(400, e.message)
        }
    })

    app.delete("/notes/:id", (req) => {
        plant id = try int(req.params["id"]) ?? 0
        if notes.remove(id) {
            return http.status(204)
        }
        return error(404, "no note {req.params["id"]}")
    })

    return app
}
```

The pieces, one at a time:

**Route parameters.** `/notes/:id` matches `/notes/7`, and
`req.params["id"]` is `"7"`, always a string. `try int(...) ?? 0` turns
it into a number, and anything that isn't a number becomes 0, which no
note has, so `/notes/abc` is a plain 404.

**Query strings.** `req.query` is a `map[str, str]` of the decoded query
string. `req.query.get("tag")` is a `str?`, and `?? ""` means "no filter".

**JSON bodies.** `req.json()` parses the body and throws a `ParseError`
if it isn't JSON. `try req.json() ?? none` turns that into a JSON null
instead, and the check after it asks for an object. Then each field is
read the careful way: `body.get("text").str()` is `none` when the field is
missing or isn't a string.

**Validation errors.** `read_note` gives back the text and the tags
together, as a [tuple](/docs/learn/collections/#tuples) that the route
takes apart, or throws `BadInput`, an error tree of our own, when the
body is wrong; the route catches exactly that tree and answers 400 with
its message. Any other error is a bug, and `net.http`
turns it into a 500 and logs it.

**Status codes.** `http.json(value, status: 201)` sets the status;
`http.status(204)` is a response with no body. The `error` helper keeps
every error in the same shape.

**Middleware.** `app.use` adds a function that runs around every request.
It gets the request and `next`, the rest of the chain. Calling
`next(req)` goes on to the route; returning a response yourself stops
there. The key check does that for every request that isn't a `GET`, in
one place, instead of in each route.

## Starting the server

`main.plum` reads its settings from environment variables, which is how
servers are usually configured, and listens:

```plum file=main.plum norun
seed io
seed os
seed net.http
seed ./store { Store }
seed ./api

plant key = os.env("NOTES_KEY") ?? ""
if key == "" {
    io.write_err("set NOTES_KEY to the API key that writes need\n")
    exit(2)
}
plant port = try int(os.env("PORT") ?? "8080") ?? 8080

plant notes = Store(os.env("NOTES_FILE") ?? "notes.json")
notes.load()
plant app = api.make_app(notes, key)

drop("Notes API on http://localhost:{port}")
app.listen(port)
```

Run it, and talk to it with `curl` from another terminal:

```text
$ NOTES_KEY=secret plum run main.plum
Notes API on http://localhost:8080

$ curl -X POST localhost:8080/notes -H 'x-api-key: secret' -d '{"text": "Water the plums"}'
{"id":1,"text":"Water the plums","tags":[]}
$ curl localhost:8080/notes/1
{"id":1,"text":"Water the plums","tags":[]}
```

`app.listen` serves until the program is stopped (Ctrl-C). Each
connection is served by a task of its own, so a slow client doesn't hold
up the others, and there is no `async` anywhere in the code.

## Trying it from Plumlang

The HTTP client is in the same module. `app.start(0, host: "127.0.0.1")`
starts the server in the background on a free port and returns the port,
so a program can start the service, send it requests, and stop it. This
one tries every route, and the mistakes too. It adds one more middleware,
which prints each request and its answer:

```plum file=try.plum
seed fs
seed path
seed net.http
seed ./store { Store }
seed ./api

plant file = path.join([fs.temp_dir(), "notes-try.json"])
if fs.exists(file) {
    fs.remove(file)
}
plant notes = Store(file)
notes.load()

plant app = api.make_app(notes, "secret")
app.use((req, next) => {
    plant res = next(req)
    drop("  {req.method} {req.path} -> {res}")
    return res
})
plant base = "http://127.0.0.1:{app.start(0, host: "127.0.0.1")}"
plant key = {"x-api-key": "secret"}

drop("Add two notes:")
plant first = http.post_json(base + "/notes", {"text": "Water the plums", "tags": ["garden"]}, headers: key)
drop(first.body)
http.post_json(base + "/notes", {"text": "Call the plumber"}, headers: key)

drop("Read them:")
drop(http.get(base + "/notes").body)
drop(http.get(base + "/notes?tag=garden").body)
drop(http.get(base + "/notes/2").body)

drop("Mistakes:")
drop(http.post_json(base + "/notes", {"text": "  "}, headers: key).body)
drop(http.post(base + "/notes", "hello", headers: key).body)
drop(http.post_json(base + "/notes", {"text": "no key"}).body)
drop(http.get(base + "/notes/99").body)

drop("Delete one:")
drop(http.request("DELETE", base + "/notes/1", headers: key).status)
drop(http.get(base + "/notes").body)
app.stop()

drop("Saved in the file:")
drop(fs.read(file).trim_end())
fs.remove(file)
```

```text output
Add two notes:
  POST /notes -> 201 Created
{"id":1,"text":"Water the plums","tags":["garden"]}
  POST /notes -> 201 Created
Read them:
  GET /notes -> 200 OK
[{"id":1,"text":"Water the plums","tags":["garden"]},{"id":2,"text":"Call the plumber","tags":[]}]
  GET /notes -> 200 OK
[{"id":1,"text":"Water the plums","tags":["garden"]}]
  GET /notes/2 -> 200 OK
{"id":2,"text":"Call the plumber","tags":[]}
Mistakes:
  POST /notes -> 400 Bad Request
{"error":"text must be a string that isn't empty"}
  POST /notes -> 400 Bad Request
{"error":"the body must be a JSON object"}
{"error":"send the API key in an x-api-key header"}
  GET /notes/99 -> 404 Not Found
{"error":"no note 99"}
Delete one:
  DELETE /notes/1 -> 204 No Content
204
  GET /notes -> 200 OK
[{"id":2,"text":"Call the plumber","tags":[]}]
Saved in the file:
[
  {
    "id": 2,
    "text": "Call the plumber",
    "tags": []
  }
]
```

Look at the request without a key: it has no log line. Middleware runs in
the order it was added. The key check came first, in `make_app`, and it
answered the request itself, so the logger, added later, never saw it.
Put a logger first when it must see everything.

`http.post_json` sends a value as JSON, `http.post` sends text, and
`http.request` takes any method. Each returns the `Response` whatever its
status: check `res.status` or `res.ok()`. They throw a `NetError` only
when the request itself fails: no server there, a broken connection, or
a timeout.

## Testing it

For tests, `app.handle(request)` is even simpler: it runs the middleware
and the route for a request and returns the response, with no network at
all. Each test runs in a fresh program, so the top-level code gives every
test an empty store:

```plum file=api_test.plum
seed fs
seed json
seed path
seed net.http
seed ./store { Store }
seed ./api

plant file = path.join([fs.temp_dir(), "notes-api-test.json"])
if fs.exists(file) {
    fs.remove(file)
}
plant app = api.make_app(Store(file), "k")
app.log_errors = bad

## A POST /notes with the API key and `body` as JSON.
branch post(body: Json) -> http.Response {
    plant headers = {"x-api-key": "k", "content-type": "application/json"}
    return app.handle(http.Request("POST", "/notes", headers: headers, body: json.stringify(body)))
}

branch test_add_and_read() {
    plant res = post({"text": "Water the plums", "tags": ["garden"]})
    assert(res.status == 201, "status {res.status}")
    plant id = res.json().get("id").int() ?? 0
    plant back = app.handle(http.Request("GET", "/notes/{id}"))
    assert(back.json().get("text").str() == "Water the plums", back.body)
}

branch test_filter_by_tag() {
    post({"text": "a", "tags": ["x"]})
    post({"text": "b"})
    plant res = app.handle(http.Request("GET", "/notes", query: {"tag": "x"}))
    assert(res.json().len() == 1, res.body)
}

branch test_empty_text_is_rejected() {
    plant res = post({"text": ""})
    assert(res.status == 400, "status {res.status}")
}

branch test_writing_needs_the_key() {
    plant res = app.handle(http.Request("DELETE", "/notes/1"))
    assert(res.status == 401, "status {res.status}")
}

branch test_missing_note() {
    plant res = app.handle(http.Request("GET", "/notes/42"))
    assert(res.status == 404, "status {res.status}")
}
```

```console
$ plum test api_test.plum
api_test.plum
  ok   test_add_and_read
  ok   test_filter_by_tag
  ok   test_empty_text_is_rejected
  ok   test_writing_needs_the_key
  ok   test_missing_note

5 passed, 0 failed
```

A request made for `app.handle` gives the path alone; a query string goes
in its `query` map, as in `test_filter_by_tag`. `app.log_errors = bad`
keeps errors that become 500s out of the test output.

## Exercises

**1. Health check.** Services often have a `GET /health` route for
monitoring. Add one that answers `{"ok": true, "notes": N}`. Add it to the
app `make_app` returns, without changing `api.plum`, and check it with
`app.handle`.

:::answer
Routes can be added to a server at any time before it serves:

```plum
seed net.http
seed ./store { Store }
seed ./api

plant notes = Store("health-check.json")
plant app = api.make_app(notes, "k")
app.get("/health", (req) => http.json({"ok": good, "notes": len(notes.notes)}))

plant res = app.handle(http.Request("GET", "/health"))
drop(res.status, res.body)
```

```text output
200 {"ok":true,"notes":0}
```

The lambda captures `notes`, a tree object, so it always sees the store's
current notes.
:::

**2. A limit.** Make `GET /notes?limit=N` return at most N notes. A
`limit` that isn't a positive number should get a 400. Write the route in
a small server of its own, with a list of strings for notes.

:::answer
```plum
seed net.http

plant names = ["plum", "pear", "fig", "quince"]
plant app = http.server()
app.get("/notes", (req) => {
    plant limit = len(names)
    if plant text = req.query.get("limit") {
        limit = try int(text) ?? 0
        if limit < 1 {
            return http.json({"error": "limit must be a positive number"}, status: 400)
        }
    }
    if limit > len(names) {
        limit = len(names)
    }
    return http.json(names[0..limit])
})

for q in ["", "2", "10", "none"] {
    plant query: map[str, str] = {:}
    if q != "" {
        query["limit"] = q
    }
    plant res = app.handle(http.Request("GET", "/notes", query: query))
    drop(res.status, res.body)
}
```

```text output
200 ["plum","pear","fig","quince"]
200 ["plum","pear"]
200 ["plum","pear","fig","quince"]
400 {"error":"limit must be a positive number"}
```

A slice past the end of a list is an `IndexError`, so the limit is cut to
the list's length first.
:::

**3. Counting requests.** Write a middleware that counts the requests the
server has answered and adds the count to each response as an
`x-request-count` header.

:::answer
The counter is a module variable that the middleware's lambda changes;
`with_header` adds a header and returns the response:

```plum
seed net.http

plant app = http.server()
plant served = 0
app.use((req, next) => {
    served += 1
    return next(req).with_header("x-request-count", str(served))
})
app.get("/", (req) => http.text("hi"))

for i in 0..3 {
    plant res = app.handle(http.Request("GET", "/"))
    drop(res.header("x-request-count") ?? "missing")
}
```

```text output
1
2
3
```
:::

## What's next

That's the end of the guide. You've gone from values and types to a
tested web service. From here:

- The [cookbook](/docs/cookbook/) has short, complete recipes for common
  jobs: files, JSON, CSV, HTTP, arguments, tasks and tests.
- The [`net.http` page](/docs/stdlib/net-http/) covers the rest of the
  module: static files, HTTPS, redirects and the client's options.
- The [standard library](/docs/stdlib/) documents every module, and the
  [language reference](/docs/language/) every rule.
- The [examples](https://github.com/plumlang/plumlang/tree/main/examples)
  in the repository include a fuller REST API in
  `examples/http/rest_api.plum`.
