---
title: HTTP clients and servers
nav: HTTP
metaTitle: HTTP clients and servers · Plumlang cookbook
description: Plumlang recipes for HTTP with net.http. Serve JSON, parse JSON from an HTTP API, POST JSON, send headers and query strings, and give up after a timeout.
lead: Serve and call HTTP APIs with net.http.
---

`seed net.http` gives the module as `http`. So that every program here
runs on its own, without the internet, each one starts a small server
on a free port, calls it, and stops it: `app.start(0, ...)` serves in
the background and gives the port it got. Against a real API, call
`http.get` with its URL in the same way.

## Serve JSON

`http.json` turns any `Json` value (maps, lists, numbers, text, `good`
and `bad`, even tree objects) into a response with the
`application/json` content type:

```plum norun
seed net.http

plant app = http.server()

app.get("/api/plants", (req) => http.json([
    {"name": "plum", "count": 3},
    {"name": "fig", "count": 1},
]))

app.get("/api/plants/:name", (req) => {
    plant name = req.params["name"]
    if name != "plum" {
        return http.json({"error": "no plant called {name}"}, 404)
    }
    return http.json({"name": name, "count": 3})
})

drop("Listening on http://localhost:8080")
app.listen(8080)
```

`app.listen` serves until the program is stopped. Try it with
`curl localhost:8080/api/plants/plum`. The second argument of
`http.json` is the status code. See [net.http](/docs/stdlib/net-http/).

## Parse JSON from an HTTP API

`http.get` gives a response whatever its status. `res.ok()` says whether
it is a 2xx, and `res.json()` parses the body:

```plum
seed net.http

plant app = http.server()
app.get("/api/plants", (req) => http.json([
    {"name": "plum", "count": 3},
    {"name": "fig", "count": 1},
]))
plant port = app.start(0, host: "127.0.0.1")

plant res = http.get("http://127.0.0.1:{port}/api/plants")
drop(res.status, res.header("content-type") ?? "")
if res.ok() {
    for item in res.json().list() ?? [] {
        drop(item.get("name").str() ?? "?", item.get("count").int() ?? 0)
    }
}

drop(http.get("http://127.0.0.1:{port}/api/trees"))
app.stop()
```

```text output
200 application/json
plum 3
fig 1
404 Not Found
```

A response prints as its status line. `https://` URLs work the same way,
with the server's certificate checked.

## Make a POST request with JSON

`http.post_json` sends any `Json` value as the body. On the server,
`req.json()` parses it:

```plum
seed net.http

plant notes: list[str] = []

plant app = http.server()
app.post("/api/notes", (req) => {
    plant text = req.json().get("text").str() ?? ""
    if text == "" {
        return http.json({"error": "text is required"}, 400)
    }
    notes.push(text)
    return http.json({"id": len(notes), "text": text}, 201)
})
plant port = app.start(0, host: "127.0.0.1")
plant url = "http://127.0.0.1:{port}/api/notes"

plant created = http.post_json(url, {"text": "water the plums"})
drop(created, created.json().get("id").int() ?? 0)

plant refused = http.post_json(url, {"title": "no text"})
drop(refused.status, refused.body)

drop(notes)
app.stop()
```

```text output
201 Created 1
400 {"error":"text is required"}
["water the plums"]
```

A body that isn't JSON makes `req.json()` throw a `ParseError`; the
server turns an error a handler doesn't catch into a 500 response. For
other bodies use `http.post(url, body, content_type: ...)`, and for other
methods `http.request("PUT", url, body)`. Every client call takes
`headers: {"Authorization": "..."}` too; a handler reads them with
`req.header(name)`, and the query string from `req.query`.

## Give up after a timeout

Every client call takes a `timeout` in seconds (30 by default). When it
runs out, the call throws a `NetError`, as it does when the server can't
be reached:

```plum
seed net.http
seed time

plant app = http.server()
app.get("/slow", (req) => {
    time.sleep(2.0)
    return http.text("finally")
})
plant port = app.start(0, host: "127.0.0.1")

try {
    drop(http.get("http://127.0.0.1:{port}/slow", timeout: 0.2).body)
} catch e: NetError {
    drop("gave up: {e.message}")
}

try {
    drop(http.get("http://127.0.0.1:1/").status)
} catch e: NetError {
    drop("can't connect: {e.message}")
}
app.stop()
```

```text output
gave up: read: timed out
can't connect: connect to 127.0.0.1 port 1: Connection refused
```

The program doesn't wait for the slow handler: when its own code ends,
tasks that are still waiting, like this one in `time.sleep`, are stopped.
