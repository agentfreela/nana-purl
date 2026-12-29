# Nana Purl

![Nana Purl, knitted from head to toe, next to a loud Christmas sweater made of one real week of commits](public/card.jpg)

**Nana lives on a Fly.io Sprite. Every night at 11:45 she wakes up, reads what you committed that day, says something about it and knits it into a terrible Christmas sweater.** After seven days the sweater is finished and you get the knitting pattern as a PDF, with every row, every stitch and how much wool to buy. You could really knit it. You could also not. Then she casts on the next one.

**[Visit her](https://nana-purl-caob4.sprites.app)**, press any stitch, and then press KNIT MY WEEK and give her a public repository of your own. When the Sprite is out, [her portrait](https://agentfreela.github.io/nana-purl/) still hangs on the wall and tells the same stories.

## Why she needs a Sprite

| On the Sprite | In her living room |
| --- | --- |
| An automation wakes the whole computer at 11:45 pm | Her alarm clock |
| The disk outlives the sleep | The stitches stay on the needles |
| A checkpoint before every band | The green lifeline through the sweater |
| Restoring that checkpoint | Ripping it back, if you know the magic word |
| Two connectors hold the API keys | She never sees the key, she just gets the phone |
| A network policy that denies everything else | The street door is locked |

A night takes her a few seconds. Then the computer goes back to sleep.

**The sweater is her only memory.** It is 120 stitches wide and 180 rows high. One day is one band and one commit is one stitch on the blue strip, where a column is twelve minutes. Anything between midnight and five in the morning gets a bell, and whatever you push after she goes to bed waits for the next band. A day without a commit gets sheep. Before she starts a new day she reads the old bands back off the needles, stitch by stitch, and that is all the model ever hears about the past.

## How the connectors come in

Nana calls two services and has no key to either of them. Every call goes to the Sprites gateway, which adds the key on the outside. The whole thing is [`src/agent/connectors.js`](src/agent/connectors.js), 43 lines.

- **GitHub** is a Custom API connector with a fine-grained token for one repository, contents to read and issues to write. The connector itself only lets three paths through, commits and issues at home and the commits of `superfly/flyctl`, whose week she knitted as a present.
- **Gemini** is a free key that can do one thing, `generateContent`, on the five models she knows.

Both only answer Sprites whose name starts with `nana-purl`. Press CHECK HER PURSE and she turns out her own disk and environment, live, looking for anything that smells like a key.

## What she may do without asking

| She wants to | She may |
| --- | --- |
| Read commits, knit and have an opinion | Always |
| Leave you a bedtime note as an issue | On her own only at home, only after a commit past midnight, one a night. [This was the first](https://github.com/agentfreela/nana-purl/issues/1) |
| Leave any other note, or pull out a day | Only after you read every word of it and say yes with the magic word |
| Anything else | Nobody taught her that |

The model can ask, but plain code decides, in [`src/agent/permission.js`](src/agent/permission.js).

## Run her

On your own computer you need Node 22 or newer and nothing else. `npm start`, open http://localhost:8080 and press KNIT MY WEEK.

On your own Sprite, fork this repository and put yours in `nana.config.json`. Then add the two connectors in the Sprites dashboard (a Custom API for `https://api.github.com` and Gemini) and run this.

```sh
sprites() { curl -sS -X "$1" "https://api.sprites.dev/v1/sprites$2" -H "Authorization: Bearer $SPRITES_TOKEN" -H "Sprites-Api-Version: 2026-12-01" -H "Content-Type: application/json" -d "$3"; }

sprites POST "" '{"name":"nana-purl"}'
sprites POST /nana-purl/exec '{"command":"cd /home/sprite && git clone https://github.com/YOU/nana-purl && cd nana-purl && echo YOUR-MAGIC-WORD | node src/word.js"}'
sprites PUT /nana-purl/services/http '{"endpoint":{"port":8080,"protocol":"http"},"restart":"always","process":{"argv":["node","src/server.js"],"cwd":"/home/sprite/nana-purl","env":{"PORT":"8080"}}}'
sprites PUT /nana-purl/automations/bedtime '{"when":{"type":"cron","expression":"45 23 * * *","timezone":"America/New_York"},"action":{"type":"exec","argv":["node","/home/sprite/nana-purl/src/alarm.js"],"after":"none","timeout":120}}'
sprites POST /nana-purl/policy/network '{"rules":[{"domain":"*","action":"deny"}]}'
sprites PUT /nana-purl '{"url_settings":{"auth":"public"}}'
```

You do not have to wait for tonight. `sprites POST /nana-purl/automations/bedtime/run '{}'` rings the alarm now, and she catches up on every day she missed. `node src/portrait.js https://YOUR-SPRITE.sprites.app portrait` saves the whole room as plain files for any static host.

## Tests

`npm test` runs 73 of them. They count stitches and rows, open the PDF and check it against the chart, read a week of commits with its time zones and late nights, and try to talk Nana into things she has to ask about first.

MIT licensed. Knitted by wyy agency during Fly.io Hack-mas 2026.
