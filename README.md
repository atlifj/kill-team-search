# Kill Team Search

A helper for playing Warhammer Kill Team. Both teams are open on the left, and the shared rules can be searched on the
right. It runs in the browser, on a computer or a phone.

**Open the app: https://atlifj.github.io/kill-team-search/**

Guide in Icelandic: [LEIDBEININGAR.md](LEIDBEININGAR.md)

![The game screen on a computer](docs/computer.png)

<img src="docs/phone.png" alt="The game screen on a phone" width="280">
<img src="docs/phone-card.png" alt="A card open on a phone" width="280">

The pictures show an example card. In the app you see the cards from your own rulebooks there.

## What it does

- **Teams**: choose operatives, equipment and ploys. The app warns when a choice breaks the selection rules.
- **Counters**: CP, VP, the wounds of every operative, and kills, which are counted from the wounds.
- **Rules search**: searches all your rulebooks at once.
- **Can I shoot?**: answer a few questions and see whether the shot is allowed, and which rules decide it.
- **Ask the rules**: ask Claude a question and get an answer that cites the rules. Needs your own Anthropic API key, and
  each question costs a little.
- **Uber nerd**: write down what happens in a game, then get a report and compare games.

## You need your own rulebooks

The rules belong to Games Workshop and are not part of this project. It only holds names and page numbers. The app reads
the rules from PDF files that you have yourself. The files never leave your device. The one exception is
"Ask the rules", which sends the text of the rules that fit the question to Anthropic.

## Use it

Open the link above, go to "My rulebooks", press "Choose your PDF folder" and choose the folder with your PDF files. If
your browser cannot choose a folder, press "Add PDF files". The PDF files are free on the
[official download page](https://www.warhammer-community.com/en-gb/downloads/kill-team/).

## Run it on your own computer

1. Install [Node.js](https://nodejs.org).
2. Download this project and open a command line in its folder.
3. Run `npm install` once.
4. Run `npm start` and open http://localhost:8123.
5. Open "My rulebooks", press "Choose your PDF folder" and choose the folder with your PDF files.

To skip step 5, put the PDF files in a folder named `KillTeam reglur`, beside the folder of this project. The app then
reads them by itself.

## Good to know

- Games, settings and the API key are kept only in your browser. "Save or open" can save all games to a file.
- `npm test` runs the tests.

## About this project

I am not a programmer. I made this with a lot of help from AI (Claude), for the Warhammer community. It is free to use,
change and share.

- This is an unofficial fan project. It is not connected to Games Workshop.
- There may be mistakes. If the app and the official rules disagree, the official rules are right.
- It comes as it is, with no promise of support or updates.
- "Ask the rules" uses your own API key, and you pay for it yourself. AI can give wrong answers.
- Found a mistake or have an idea? Open an issue here on GitHub.

## Licence

The code has the [MIT licence](LICENSE). The licence covers the code only. Warhammer, Kill Team and the rules belong to
Games Workshop. Please do not add rule text, cards or PDF files to this project.

The app also uses [PDF.js](licenses/pdfjs-dist.txt) and the fonts [Saira Condensed](licenses/saira-condensed.txt) and
[Source Sans 3](licenses/source-sans-3.txt), which have their own licences.
