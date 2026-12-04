# Security

## Supported versions

The latest minor version of the latest major version gets security fixes. When a new minor version comes out, the one
before it stops getting them.

## Reporting a vulnerability

Write to [oss@kurvball.ca](mailto:oss@kurvball.ca), or, once the repository is public, report it privately through
GitHub: on the **Security** tab, choose **Report a vulnerability**. Don't open a public issue, a pull request or a
discussion for it.

Say:

- what an attacker can do, and what they need first;
- the steps to reproduce it, with the Oriel version, the browser or desktop shell, and the operating system;
- the smallest props, Markdown or transcript that shows it, with anything private left out.

Reproduce it yourself before you report it. An AI-generated report nobody has reproduced is closed (see
[AI_POLICY.md](AI_POLICY.md)).

## What to expect

1. The maintainer acknowledges the report within 3 business days, says whether it is taken as a vulnerability, and
   asks what's missing. With no answer after 6 business days, write to [oss@kurvball.ca](mailto:oss@kurvball.ca).
2. If it is one, the fix is made in private and released as a patch of the latest minor version.
3. The advisory is published with the release. It credits you, unless you'd rather it didn't.

Please keep it private until the advisory is published.

## What Oriel draws, and what it never does

Oriel draws text that a model wrote, and a model's text can carry an attacker's words. So Oriel treats every string it
is given as data:

- Markdown never renders raw HTML, in either profile.
- Remote and data images are blocked: an image shows its alt text until the app allows it, so a reply can't leak data
  through an image address.
- Links open through the app's host, never by Oriel itself; the safe profile renders them as text.
- Code is highlighted with classes, never inline styles or HTML strings.

Oriel makes no network request, opens no window, and calls no host API. The `oriel record` command reads only the
transcript files it is given, writes only to standard output and standard error, and always scrubs home paths, email
addresses and tokens of known shapes. Scrubbing is a safety net, not a guarantee: keep real transcripts and recordings
made from them out of anything you share.

## Out of scope

| Report                                                                                 | Why it is out of scope                                                  |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| What a model says: a prompt injection that persuades a person, an answer that is wrong | Oriel draws the text; the product that runs the agent acts on it        |
| A secret the product put in the run model, shown on screen                             | Oriel draws what it is given; keep secrets out of what people see       |
| A link or file the host opens when a person chooses it                                 | The app's host decides what opening means                               |
| A secret the recorder's patterns don't know                                            | Scrubbing is a safety net; report a common token shape as a bug instead |
| Vulnerabilities in React, a browser or a dependency with no path through Oriel         | Report them to that project                                             |

A way to make Oriel render raw HTML, run script, load a remote resource or send data anywhere without the app asking
is in scope.
